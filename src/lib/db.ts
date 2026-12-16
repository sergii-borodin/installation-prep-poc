import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

// One client per server process. In development, Next.js reloads modules on
// every change, so keep the client on globalThis instead of opening a new
// connection pool each time.
const globalForPrisma = globalThis as unknown as {
  prisma?: { $disconnect(): Promise<void> };
};

function createClient() {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.INSTALLATION_PREP_DB_DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. See .env.example.");
  }
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

// After `prisma generate` the dev server reloads the generated client, so a
// client kept from before is an instance of the old class and would not know
// new tables. Replace it instead of reusing it.
const cached = globalForPrisma.prisma;
if (cached && !(cached instanceof PrismaClient)) void cached.$disconnect();

export const db =
  cached instanceof PrismaClient ? cached : createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

/**
 * For interactive transactions. Prisma's default 5 s limit is too tight when
 * Neon is waking up from sleep, which happens after a few idle minutes.
 */
export const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 15_000 };
