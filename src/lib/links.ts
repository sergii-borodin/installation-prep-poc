// Resolves a customer link token to the order it belongs to.
// The order always comes from the token, never from anything the browser sends.
import "server-only";
import { db } from "@/lib/db";

/**
 * Only the order fields the customer needs: the order number and the machine
 * facts (null = unknown, so the customer is asked). Never prices, order
 * decisions (system type, screen, antenna, tiltrotator, swing boom), internal
 * notes or customer data.
 */
export type CustomerOrder = {
  ref: string;
  facts: {
    brand: string | null;
    model: string | null;
    operatingWeight: number | null;
    year: number | null;
    acOnRoof: boolean | null;
    tiltrotatorBrand: string | null;
    machineLocation: "YARD" | "SITE" | "DEALER" | null;
    installationWeek: string | null;
  };
};

export type LinkLookup =
  | { state: "ok"; linkId: string; order: CustomerOrder }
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

  const { number, ...facts } = link.order;
  return { state: "ok", linkId: link.id, order: { ref: number, facts } };
}
