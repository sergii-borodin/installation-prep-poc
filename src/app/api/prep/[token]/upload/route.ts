// Hands out a short-lived token so the phone can upload one photo straight to
// the private Blob store. The photo itself never passes through this route.
// The token only allows a JPEG of at most 5 MB at this order's path for an
// allowed slot. Registering the photo happens in photos/[slot] afterwards.
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { resolveLink } from "@/lib/links";
import { PHOTO_CONTENT_TYPE, PHOTO_MAX_BYTES, UPLOAD_TOKEN_MS, isPhotoPathname, isPhotoSlot } from "@/lib/photos";
import { linkProblem, problem } from "@/lib/prep-request";

export async function POST(request: Request, ctx: RouteContext<"/api/prep/[token]/upload">) {
  const { token } = await ctx.params;
  const link = await resolveLink(token);
  if (link.state !== "ok") return linkProblem(link.state);

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return problem(400, "bad-body");
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload, multipart) => {
        const slot = clientPayload ?? "";
        if (multipart || !isPhotoSlot(link.plan, slot) || !isPhotoPathname(link.plan, slot, pathname, false)) {
          throw new Error("Upload not allowed");
        }
        return {
          allowedContentTypes: [PHOTO_CONTENT_TYPE],
          maximumSizeInBytes: PHOTO_MAX_BYTES,
          validUntil: Date.now() + UPLOAD_TOKEN_MS,
          addRandomSuffix: true,
          allowOverwrite: false,
        };
      },
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("photo upload token refused", error instanceof Error ? error.message : error);
    return problem(400, "upload-refused");
  }
}
