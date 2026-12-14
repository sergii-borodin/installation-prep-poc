// Resolves a customer link token to the order it belongs to.
// The order always comes from the token, never from anything the browser sends.
import "server-only";
import { db } from "@/lib/db";

/** Only the order fields the customer needs. No prices, notes or customer data. */
export type CustomerOrder = {
  ref: string;
  machine: string;
  tiltrotator: string;
  antenna: string;
  screen: string;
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
          machine: true,
          tiltrotator: true,
          antenna: true,
          screen: true,
        },
      },
    },
  });

  if (!link) return { state: "invalid" };
  if (link.status === "REVOKED" || link.revokedAt) return { state: "revoked" };
  if (link.status === "SUBMITTED") return { state: "submitted" };
  if (link.expiresAt.getTime() <= Date.now()) return { state: "expired" };

  const { number, ...machine } = link.order;
  return { state: "ok", linkId: link.id, order: { ref: number, ...machine } };
}
