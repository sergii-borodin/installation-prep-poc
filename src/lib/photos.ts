// Rules for customer photos in the private Vercel Blob store.
// Photos go from the phone straight to Blob (client upload), never through
// our API routes; the server only hands out upload tokens and records them.
import "server-only";
import { catD6Photos, photosFor, type Plan } from "@/app/lib/data";

/** Phones compress to about 0.3–0.6 MB, so 5 MB leaves plenty of room. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_CONTENT_TYPE = "image/jpeg";
/** How long an upload token works. */
export const UPLOAD_TOKEN_MS = 5 * 60 * 1000;

/**
 * A slot this order may upload to: the plan's photos, plus the Cat D6
 * connector, which depends on an answer the customer can still change.
 */
export function isPhotoSlot(plan: Plan, slot: string): boolean {
  return [...plan.photos, ...catD6Photos].some((photo) => photo.id === slot);
}

/** The slots that must have a photo before the answers can be sent. */
export function requiredSlots(plan: Plan, machine: { brand: string; model: string }): string[] {
  return photosFor(plan, machine).map((photo) => photo.id);
}

/**
 * The browser asks for `orders/<order number>/<slot>.jpg`; Blob adds a random
 * suffix. Anything else is refused, so one link can never write or claim
 * files that belong to another order or slot.
 */
export function isPhotoPathname(plan: Plan, slot: string, pathname: string, withSuffix: boolean): boolean {
  const base = `orders/${escape(plan.ref)}/${escape(slot)}`;
  const pattern = withSuffix ? `^${base}-[A-Za-z0-9]+\\.jpg$` : `^${base}\\.jpg$`;
  return new RegExp(pattern).test(pathname);
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
