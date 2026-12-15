// Saves the customer's form as a DRAFT submission while they fill it in.
// The first save is the customer's first real action, so it marks the link
// OPENED (page loads do not: email scanners open links).
// Never writes to the order.
import { TRANSACTION_OPTIONS, db } from "@/lib/db";
import { problem, readPrepRequest } from "@/lib/prep-request";

export async function PUT(request: Request, ctx: RouteContext<"/api/prep/[token]/draft">) {
  const { token } = await ctx.params;
  const read = await readPrepRequest(request, token);
  if ("error" in read) return read.error;
  const { link, answers } = read;

  const saved = await db.$transaction(async (tx) => {
    // Only a DRAFT may change: once sent, the answers are fixed.
    const updated = await tx.submission.updateMany({
      where: { linkId: link.linkId, status: "DRAFT" },
      data: { answers },
    });
    if (updated.count === 0) {
      const existing = await tx.submission.findUnique({
        where: { linkId: link.linkId },
        select: { id: true },
      });
      if (existing) return false;
      await tx.submission.create({ data: { linkId: link.linkId, answers } });
    }
    await tx.link.updateMany({
      where: { id: link.linkId, status: "SENT" },
      data: { status: "OPENED", openedAt: new Date() },
    });
    return true;
  }, TRANSACTION_OPTIONS);

  if (!saved) return problem(410, "submitted");
  return Response.json({ state: "saved" }, { headers: { "Cache-Control": "no-store" } });
}
