// Resolves a customer link token to the order it belongs to.
// The order always comes from the token, never from anything the browser sends.
import "server-only";
import type { Answers, Plan } from "@/app/lib/data";
import { readDraft } from "@/lib/answers";
import { db } from "@/lib/db";
import { buildPlan } from "@/lib/plan";

/**
 * On success the customer gets a Plan: the order number, their own company
 * name, the machine facts sales knew and which questions and photos apply.
 * Never prices, order decisions, internal notes or other customer data. `draft` is what someone with
 * this link saved earlier, so the boss and the driver see the same answers.
 */
export type LinkLookup =
  | { state: "ok"; linkId: string; plan: Plan; draft: Answers | null; photos: SavedPhoto[] }
  | { state: "invalid" | "expired" | "revoked" | "submitted" };

/** A photo already saved for this link. `version` changes on a retake. */
export type SavedPhoto = { slot: string; version: number };

// randomBytes(32).toString("base64url") is always 43 characters.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export async function resolveLink(token: string): Promise<LinkLookup> {
  if (!TOKEN_PATTERN.test(token)) return { state: "invalid" };

  const link = await db.link.findUnique({
    where: { token },
    select: {
      id: true,
      status: true,
      expiresAt: true,
      revokedAt: true,
      submission: {
        select: {
          status: true,
          answers: true,
          photos: { select: { slot: true, createdAt: true } },
        },
      },
      order: {
        select: {
          number: true,
          customer: { select: { displayName: true } },
          tiltrotator: true,
          swingBoom: true,
          brand: true,
          model: true,
          operatingWeight: true,
          year: true,
          acOnRoof: true,
          tiltrotatorBrand: true,
          machineLocation: true,
          installationWeek: true,
        },
      },
    },
  });

  if (!link) return { state: "invalid" };
  if (link.status === "REVOKED" || link.revokedAt) return { state: "revoked" };
  if (link.status === "SUBMITTED") return { state: "submitted" };
  if (link.expiresAt.getTime() <= Date.now()) return { state: "expired" };

  // A submission created by a first photo has no answers yet ({}): then the
  // form starts from what sales knew, not from an empty draft.
  const answers = link.submission?.answers;
  const hasAnswers =
    typeof answers === "object" && answers !== null && Object.keys(answers).length > 0;
  const draft = link.submission?.status === "DRAFT" && hasAnswers ? readDraft(answers) : null;
  const photos = (link.submission?.photos ?? []).map((photo) => ({
    slot: photo.slot,
    version: photo.createdAt.getTime(),
  }));
  return { state: "ok", linkId: link.id, plan: buildPlan(link.order, new Date()), draft, photos };
}
