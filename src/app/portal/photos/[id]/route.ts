// Shows one customer photo to staff. The Blob store is private, so the photo
// is streamed from Blob through here. Locked by src/proxy.ts; checked again.
import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { checkStaff } from "@/lib/staff-auth";

export async function GET(request: Request, ctx: RouteContext<"/portal/photos/[id]">) {
  if (checkStaff(request.headers.get("authorization")) !== "ok") return new Response(null, { status: 401 });
  const { id } = await ctx.params;
  const photo = await db.photo.findUnique({ where: { id }, select: { pathname: true } });
  if (!photo) return new Response(null, { status: 404 });

  const result = await get(photo.pathname, { access: "private" });
  if (!result || result.statusCode !== 200) return new Response(null, { status: 404 });
  return new Response(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}
