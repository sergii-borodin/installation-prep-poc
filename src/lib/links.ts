// Resolves a customer link token to the order it belongs to.
// The order always comes from the token, never from anything the browser sends.
import "server-only";
import type { Plan } from "@/app/lib/data";
import { db } from "@/lib/db";
import { buildPlan } from "@/lib/plan";

/**
 * On success the customer gets a Plan: the order number, the machine facts
 * sales knew and which questions and photos apply. Never prices, order
 * decisions, internal notes or customer data.
 */
export type LinkLookup =
  | { state: "ok"; linkId: string; plan: Plan }
  | { state: "invalid" | "expired" | "revoked" | "submitted" };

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
      order: {
        select: {
          number: true,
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

  return { state: "ok", linkId: link.id, plan: buildPlan(link.order, new Date()) };
}
