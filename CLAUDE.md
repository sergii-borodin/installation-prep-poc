# Installation prep prototype

Proof of concept, built in a 7-day internship sprint (demo on 17 December 2026). Not production code: keep it simple, readable and easy to hand over to the company's IT team.

Goal: every installation done in one day, because everything is known and checked before the installer arrives.

## What it does

Staff create an order in a fake order portal and create a unique link for it. A staff member sends the link personally. The customer opens it on a phone, with no login, confirms the machine details, answers attachment questions, takes guided photos, picks an installation week and completes a readiness checklist. The answers are saved as a submission on the order. The service team reviews the submission and applies the answers they accept to the order before installation.

Quotes are out of scope: the prototype starts at the order. In the real process the order comes from an accepted quote in Business Central.

## Stack

- Next.js 16 (App Router, TypeScript), one app, deployed on Vercel
- PostgreSQL on Neon, Prisma ORM 7 with `@prisma/adapter-neon` (pin all Prisma packages to `@7`)
- Photos: compressed in the browser, uploaded straight to Vercel Blob (client upload), URL saved in the database
- Plain CSS in `src/app/globals.css` (no Tailwind)

## Structure

- `/` redirects to `/portal` (set in `next.config.ts`)
- `src/app/portal/...` - staff portal: order list, create order, order detail, create link, review submission
- `src/app/prep/[token]/page.tsx` - customer wizard (server page that reads the token, then client components, mobile first)
- `src/app/components/` - `Wizard.tsx`, `ui.tsx`, `camera.tsx` (ported from the earlier Vite sketch)
- `src/app/lib/` - `data.ts` (steps, photo slots, labels), `capture.ts` (photo framing)
- `src/app/i18n/` - `strings.ts` (all text, Danish and English), `i18n.tsx` (language context)
- `src/app/api/...` - route handlers; the customer side talks to data only through these
- `prisma/schema.prisma` - data model; `prisma.config.ts` - CLI connection; `src/lib/db.ts` - Prisma client

## Data model

Customer → SalesOrder → Link → Submission → Photo. Customer and order fields follow Business Central API v2 (`customer`, `salesOrder`); the order `number` is the reference shown to the customer. Link, Submission and Photo are new.

Statuses:
- Order: OPEN → INFO_RECEIVED → READY → INSTALLED
- Link: SENT → OPENED → SUBMITTED (read-only), or REVOKED
- Submission: DRAFT → SUBMITTED → REVIEWED

How customer answers reach the order:
1. The customer's answers and photos are saved only in Submission and Photo.
2. When the customer submits, the server sets the link to SUBMITTED and the order to INFO_RECEIVED. That status change is the only order change a customer action causes.
3. Staff open the order, compare each answer with the order's current value, and apply the ones they accept. Applying copies them to the order; photos and checklist answers stay on the submission.
4. Staff mark the submission REVIEWED and, when nothing is missing, the order READY.

## Rules that must not be broken

- The customer never writes to SalesOrder. Customer input goes into Submission and Photo; only staff change the order.
- The server resolves the order from the link token. Never trust an order id sent by the browser.
- Tokens: `randomBytes(32).toString("base64url")`, unique, with an expiry. Check expiry and revocation on every customer request.
- The customer API returns only the fields the customer needs: never prices, internal notes or other customers' data.
- Mark a link OPENED on the customer's first real action, not on page load (email scanners open links).
- Photos never pass through our API routes (Vercel's 4.5 MB request limit). Validate file type and size when issuing the upload token.

## Product decisions

- The link is sent once the order exists. Greeting: "Thank you for choosing Unicontrol".
- Danish is the default language; English is an optional toggle.
- One link can be shared: the boss fills in machine details, the driver completes the checklist.
- Photos are required (no skip button). One photo per slot; a retake replaces it.
- No sign-in, no automatic emails or SMS, no real integration with the company's systems. Seeded fake data only.

## Next.js 16 notes

- Read the guide in `node_modules/next/dist/docs/` before using a Next API (see `AGENTS.md`): APIs differ from older versions.
- Cache Components is on. Wrap database reads in `<Suspense>`; do not use `"use cache"` for order or customer data, which must be fresh.
- Client components still render once on the server: no `window`, `navigator` or `document` during render. Read URL parameters from `params` and `searchParams` in the server page and pass them down.
- Random or time-based values (for example which fields to ask) are chosen on the server and passed down, so server and browser render the same thing.

## Conventions

- Small, working steps. Run `npm run lint` and `npx tsc --noEmit` before committing.
- Keep all user-facing text in `strings.ts`, in Danish and English.
- Secrets only in environment variables (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN`), never in code.
- No real customer data, names or prices in seed data or commits.
- Test the camera and upload flow on a real phone (iPhone HEIC and Android).
