// Browser side of a customer photo: shrink it, upload it straight to the
// private Blob store, then tell our server which file belongs to the slot.
import { upload } from "@vercel/blob/client";

/** Long edge in pixels. Enough to read labels and hoses, small enough for a site connection. */
const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.82;

/**
 * Turns any photo the phone gives us (camera frame, JPEG, iPhone HEIC) into a
 * JPEG of at most 1600 px. The browser decodes it, so HEIC works wherever the
 * phone can show it, and the photo is turned the right way up.
 */
export async function compressPhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) throw new Error("Could not encode photo");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type UploadResult = "saved" | "failed" | { closed: string };

/** Uploads one compressed photo and records it on the submission. */
export async function uploadPhoto(token: string, orderRef: string, slot: string, photo: Blob): Promise<UploadResult> {
  try {
    const blob = await upload(`orders/${orderRef}/${slot}.jpg`, photo, {
      access: "private",
      contentType: "image/jpeg",
      handleUploadUrl: `/api/prep/${token}/upload`,
      clientPayload: slot,
    });
    const response = await fetch(`/api/prep/${token}/photos/${slot}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pathname: blob.pathname }),
    });
    if (response.ok) return "saved";
    if (response.status === 410) {
      const body = (await response.json().catch(() => ({}))) as { state?: string };
      return { closed: body.state ?? "submitted" };
    }
    return "failed";
  } catch {
    return "failed";
  }
}
