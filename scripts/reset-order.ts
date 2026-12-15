// Puts an order back to "link sent, nothing answered", so its link can be
// used again (for a demo or after a test). Deletes the order's submission,
// its photo rows and its photo files in Blob. Revoked links stay revoked.
// The order's own values (decisions and facts) are not changed.
//
//   npm run order:reset -- SO-1001
import { del, list } from "@vercel/blob";
import { APP_URL, db } from "./db";

async function main() {
  const number = process.argv[2];
  if (!number) throw new Error("Usage: npm run order:reset -- SO-1001");

  const order = await db.salesOrder.findUnique({
    where: { number },
    select: { id: true, status: true, links: { select: { token: true, status: true } } },
  });
  if (!order) throw new Error(`No order ${number}`);

  await db.$transaction([
    db.submission.deleteMany({ where: { link: { orderId: order.id } } }), // photo rows cascade
    db.link.updateMany({
      where: { orderId: order.id, status: { not: "REVOKED" } },
      data: { status: "SENT", openedAt: null, submittedAt: null },
    }),
    db.salesOrder.update({ where: { id: order.id }, data: { status: "OPEN" } }),
  ]);

  // Photo files live in orders/<number>/ (see src/lib/photos.ts).
  let deleted = 0;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `orders/${number}/`, cursor });
      if (page.blobs.length) await del(page.blobs.map((blob) => blob.url));
      deleted += page.blobs.length;
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } else {
    console.warn("BLOB_READ_WRITE_TOKEN is not set: photo files were not deleted.");
  }

  console.log(`Reset ${number} (was ${order.status}); deleted ${deleted} photo files.`);
  for (const link of order.links.filter((link) => link.status !== "REVOKED")) {
    console.log(`  ${APP_URL}/prep/${link.token}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
