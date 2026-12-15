// Database client for the command-line scripts in this folder.
// Reads .env.local like the app does; never prints the connection string.
import { config } from "dotenv";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

const connectionString =
  process.env.DATABASE_URL ?? process.env.INSTALLATION_PREP_DB_DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set. Run `vercel env pull .env.local`.");

export const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

/** Where printed links point. Override with APP_URL, e.g. a preview deployment. */
export const APP_URL = process.env.APP_URL ?? "https://installation-prep-poc.vercel.app";
