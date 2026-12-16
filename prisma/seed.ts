// Fake demo data. Run with `npm run db:seed`. Wipes all tables first,
// so every demo link changes. No real customers, names, phone numbers or
// prices here (see CLAUDE.md). Brand and model names are product names only.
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
const freshLink = () => ({
  token: newToken(),
  expiresAt: new Date(Date.now() + 30 * DAY),
});

async function main() {
  await db.photo.deleteMany();
  await db.submission.deleteMany();
  await db.link.deleteMany();
  await db.salesOrder.deleteMany();
  await db.customer.deleteMany();

  const a = await db.customer.create({
    data: {
      number: "C-1001",
      displayName: "Demo Entreprenør A/S",
      email: "kontakt@demo-entreprenor.example",
    },
  });
  const b = await db.customer.create({
    data: {
      number: "C-1002",
      displayName: "Test Anlæg ApS",
      email: "info@test-anlaeg.example",
    },
  });
  const c = await db.customer.create({
    data: {
      number: "C-1003",
      displayName: "Eksempel Maskinservice ApS",
      email: "mail@eksempel-maskinservice.example",
    },
  });

  // 1. Sales knew almost everything: the customer checks the values, gives
  //    the installation week and contact, and takes photos.
  //    Tiltrotator + swing boom: sensor, hoses and swing joint photos.
  const known = await db.salesOrder.create({
    data: {
      number: "SO-1001",
      customerId: a.id,
      systemType: "THREE_D",
      screen: "INCH_10",
      antennaPosition: "CAB_ROOF",
      tiltrotator: true,
      swingBoom: true,
      brand: "Volvo",
      model: "ECR88D",
      operatingWeight: 9.1,
      year: 2021,
      acOnRoof: false,
      tiltrotatorBrand: "Engcon",
      machineLocation: "YARD",
      links: { create: freshLink() },
    },
    include: { links: true },
  });

  // 2. Partly known: brand and weight known; model, year, AC and location
  //    asked. No tiltrotator, no swing boom: bucket photo instead.
  const partly = await db.salesOrder.create({
    data: {
      number: "SO-1002",
      customerId: b.id,
      systemType: "TWO_D",
      screen: "INCH_8",
      antennaPosition: "COUNTERWEIGHT",
      tiltrotator: false,
      swingBoom: false,
      brand: "CAT",
      operatingWeight: 14.5,
      internalNote: "Ask about the old system before installation.",
      links: { create: freshLink() },
    },
    include: { links: true },
  });

  // 3. Only the order decisions are set: every machine question is asked.
  //    Tiltrotator, no swing boom.
  const decisionsOnly = await db.salesOrder.create({
    data: {
      number: "SO-1003",
      customerId: c.id,
      systemType: "THREE_D",
      screen: "INCH_10",
      antennaPosition: "COUNTERWEIGHT",
      tiltrotator: true,
      swingBoom: false,
      links: { create: freshLink() },
    },
    include: { links: true },
  });

  // 4. Already submitted, waiting for staff review. The answers fill the
  //    order's gaps; staff decide which to apply. No phone number in seed
  //    data, so the contact has a first name only.
  await db.salesOrder.create({
    data: {
      number: "SO-1004",
      customerId: b.id,
      status: "INFO_RECEIVED",
      systemType: "TWO_D",
      screen: "INCH_8",
      antennaPosition: "CAB_ROOF",
      tiltrotator: false,
      swingBoom: true,
      brand: "Kubota",
      model: "KX080-4",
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
                machine: { operatingWeight: 8.2, year: 2019, acOnRoof: true },
                oldSystem: "no",
                machineLocation: "SITE",
                installationWeek: "2027-W03",
                contact: { firstName: "Mads" },
                checklist: { battery: true, fuel: true, cab: true, parked: true },
                filledBy: "Anne",
              },
            },
          },
        },
      },
    },
  });

  console.log("Seeded 3 customers and 4 orders. Demo links:");
  for (const order of [known, partly, decisionsOnly]) {
    const token = order.links[0]?.token;
    console.log(`  ${order.number}: http://localhost:3000/prep/${token}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
