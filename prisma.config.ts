// Prisma CLI settings (migrate, generate, seed, studio). The app itself
// connects in src/lib/db.ts.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js reads .env.local by itself; the Prisma CLI does not.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (unpooled) connection to Neon.
    // Vercel's Neon integration added the INSTALLATION_PREP_DB_ prefix.
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.INSTALLATION_PREP_DB_DATABASE_URL_UNPOOLED,
  },
});
