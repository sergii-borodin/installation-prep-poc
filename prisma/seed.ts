// Fake demo data. Run with `npx prisma db seed`. Wipes all tables first.
// No real customers, names or prices here (see CLAUDE.md).
import { randomBytes } from "node:crypto";
import { config } from "dotenv";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

const connectionString =
  process.env.DATABASE_URL ?? process.env.INSTALLATION_PREP_DB_DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set.");
const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

const DAY = 24 * 60 * 60 * 1000;
const newToken = () => randomBytes(32).toString("base64url");

async function main() {
  await db.photo.deleteMany();
  await db.submission.deleteMany();
  await db.link.deleteMany();
  await db.salesOrder.deleteMany();
  await db.customer.deleteMany();

  const north = await db.customer.create({
    data: {
      number: "C-1001",
      displayName: "Demo Entreprenør A/S",
      email: "kontakt@demo-entreprenor.example",
    },
  });
  const field = await db.customer.create({
    data: {
      number: "C-1002",
      displayName: "Test Anlæg ApS",
      email: "info@test-anlaeg.example",
    },
  });

  // 1. Order with a fresh link: use this one for the demo.
  const demo = await db.salesOrder.create({
    data: {
      number: "SO-1001",
      customerId: north.id,
      machine: "Small excavator with swing boom",
      tiltrotator: "Yes",
      antenna: "Cab roof",
      screen: "Large",
      links: {
        create: { token: newToken(), expiresAt: new Date(Date.now() + 30 * DAY) },
      },
    },
    include: { links: true },
  });

  // 2. Order with gaps the customer has to fill in, and no link yet.
  await db.salesOrder.create({
    data: {
      number: "SO-1002",
      customerId: field.id,
      machine: "Midi excavator",
      internalNote: "Ask about the old system before installation.",
    },
  });

  // 3. Order the customer has already answered, waiting for review.
  await db.salesOrder.create({
    data: {
      number: "SO-1003",
      customerId: field.id,
      status: "INFO_RECEIVED",
      machine: "Wheeled excavator",
      tiltrotator: "No",
      antenna: "",
      screen: "Small",
      links: {
        create: {
          token: newToken(),
          status: "SUBMITTED",
          expiresAt: new Date(Date.now() + 30 * DAY),
          openedAt: new Date(Date.now() - 2 * DAY),
          submittedAt: new Date(Date.now() - DAY),
          submission: {
            create: {
              status: "SUBMITTED",
              submittedAt: new Date(Date.now() - DAY),
              answers: {
                antenna: "Cab roof",
                attachments: { tiltrotator: "no", quickCoupler: "yes", oldSystem: "not-sure" },
                installationWeek: "2027-W03",
                checklist: { battery: true, fuel: true, cab: true, parked: true },
              },
            },
          },
        },
      },
    },
  });

  const token = demo.links[0]?.token;
  console.log("Seeded 2 customers and 3 orders.");
  console.log(`Demo link for ${demo.number}: http://localhost:3000/prep/${token}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
