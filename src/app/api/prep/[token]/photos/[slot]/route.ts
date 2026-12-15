// One photo slot of a customer's submission.
// PUT: the phone has uploaded a photo to Blob; record it (a retake replaces
//      the old photo and deletes its file).
// GET: show the saved photo. The store is private, so it is streamed from
//      Blob through here after the link is checked.
import { BlobNotFoundError, del, get, head } from "@vercel/blob";
import { TRANSACTION_OPTIONS, db } from "@/lib/db";
import { resolveLink } from "@/lib/links";
import { PHOTO_CONTENT_TYPE, PHOTO_MAX_BYTES, isPhotoPathname, isPhotoSlot } from "@/lib/photos";
import { linkProblem, problem } from "@/lib/prep-request";

type Context = RouteContext<"/api/prep/[token]/photos/[slot]">;

export async function PUT(request: Request, ctx: Context) {
  const { token, slot } = await ctx.params;
  const link = await resolveLink(token);
  if (link.state !== "ok") return linkProblem(link.state);
  if (!isPhotoSlot(link.plan, slot)) return problem(404, "no-such-slot");

  const body = (await request.json().catch(() => null)) as { pathname?: unknown } | null;
  const pathname = typeof body?.pathname === "string" ? body.pathname : "";
  if (!isPhotoPathname(link.plan, slot, pathname, true)) return problem(400, "bad-pathname");

  // Do not trust the browser: ask Blob what was really uploaded.
  let blob;
  try {
    blob = await head(pathname);
  } catch (error) {
    if (error instanceof BlobNotFoundError) return problem(400, "not-uploaded");
    throw error;
  }
  if (blob.contentType !== PHOTO_CONTENT_TYPE || blob.size > PHOTO_MAX_BYTES) {
    await del(pathname);
    return problem(400, "bad-file");
  }

  const replaced = await db.$transaction(async (tx) => {
    // Photos hang on the draft submission; create it if this is the first action.
    const submission = await tx.submission.upsert({
      where: { linkId: link.linkId },
      create: { linkId: link.linkId },
      update: {},
      select: { id: true, status: true, photos: { where: { slot }, select: { pathname: true } } },
    });
    if (submission.status !== "DRAFT") return { ok: false as const };

    const data = { url: blob.url, pathname, contentType: blob.contentType, size: blob.size, createdAt: new Date() };
    await tx.photo.upsert({
      where: { submissionId_slot: { submissionId: submission.id, slot } },
      create: { submissionId: submission.id, slot, ...data },
      update: data,
    });
    await tx.link.updateMany({
      where: { id: link.linkId, status: "SENT" },
      data: { status: "OPENED", openedAt: new Date() },
    });
    return { ok: true as const, oldPathname: submission.photos[0]?.pathname };
  }, TRANSACTION_OPTIONS);

  if (!replaced.ok) {
    await del(pathname);
    return problem(410, "submitted");
  }
  // A retake replaces the photo: remove the old file so nothing is left behind.
  if (replaced.oldPathname && replaced.oldPathname !== pathname) {
    await del(replaced.oldPathname).catch(() => undefined);
  }
  return Response.json({ state: "saved" }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(_request: Request, ctx: Context) {
  const { token, slot } = await ctx.params;
  const link = await resolveLink(token);
  if (link.state !== "ok") return linkProblem(link.state);

  const photo = await db.photo.findFirst({
    where: { slot, submission: { linkId: link.linkId } },
    select: { pathname: true },
  });
  if (!photo) return problem(404, "no-photo");

  const result = await get(photo.pathname, { access: "private" });
  if (!result || result.statusCode !== 200) return problem(404, "no-photo");
  return new Response(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-cache",
    },
  });
}
