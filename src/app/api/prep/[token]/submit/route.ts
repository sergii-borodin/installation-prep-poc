// Sends the customer's answers. In one transaction:
// - the submission gets the checked answers and becomes SUBMITTED,
// - the link becomes SUBMITTED (read-only from now on),
// - the order becomes INFO_RECEIVED. That status is the only order change a
//   customer action causes; staff apply the answers themselves after review.
import { readSubmission } from "@/lib/answers";
import { TRANSACTION_OPTIONS, db } from "@/lib/db";
import { requiredSlots } from "@/lib/photos";
import { problem, readPrepRequest } from "@/lib/prep-request";

export async function POST(request: Request, ctx: RouteContext<"/api/prep/[token]/submit">) {
  const { token } = await ctx.params;
  const read = await readPrepRequest(request, token);
  if ("error" in read) return read.error;
  const { link } = read;

  // Checked again here against the order's own plan: the browser's checks
  // are only for the customer's convenience.
  const checked = readSubmission(link.plan, read.answers);
  if (!checked.ok) return problem(422, "missing", { missing: checked.missing });

  // Every photo this order needs must be uploaded and recorded.
  const saved = await db.photo.findMany({
    where: { submission: { linkId: link.linkId } },
    select: { slot: true },
  });
  const savedSlots = new Set(saved.map((photo) => photo.slot));
  if (requiredSlots(link.plan, checked.value.machine).some((slot) => !savedSlots.has(slot))) {
    return problem(422, "missing", { missing: ["photos"] });
  }

  const now = new Date();
  const sent = await db.$transaction(async (tx) => {
    // Claim the link first, so two people pressing Send at once cannot both send.
    const claimed = await tx.link.updateMany({
      where: { id: link.linkId, status: { in: ["SENT", "OPENED"] } },
      data: { status: "SUBMITTED", submittedAt: now },
    });
    if (claimed.count === 0) return null;

    // Sending without any earlier save still counts as opening the link.
    await tx.link.updateMany({
      where: { id: link.linkId, openedAt: null },
      data: { openedAt: now },
    });
    const submission = await tx.submission.upsert({
      where: { linkId: link.linkId },
      create: { linkId: link.linkId, status: "SUBMITTED", answers: checked.value, submittedAt: now },
      update: { status: "SUBMITTED", answers: checked.value, submittedAt: now },
      select: { link: { select: { orderId: true } } },
    });
    await tx.salesOrder.update({
      where: { id: submission.link.orderId },
      data: { status: "INFO_RECEIVED" },
    });
    return true;
  }, TRANSACTION_OPTIONS);

  if (!sent) return problem(410, "submitted");
  return Response.json({ state: "submitted" }, { headers: { "Cache-Control": "no-store" } });
}
