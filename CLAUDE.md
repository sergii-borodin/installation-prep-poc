# Installation prep prototype

Proof of concept, built in a 7-day internship sprint (demo on 17 December 2026). Not production code: keep it simple, readable and easy to hand over to the company's IT team.

## What it does

A salesperson creates a quote in a fake order portal. When the customer accepts it, the quote becomes an order and a unique link is created. The salesperson (or the service team) sends the link personally. The customer opens it on a phone, with no login, confirms the machine details, answers attachment questions, takes guided photos, picks an installation week and completes a readiness checklist. Answers come back to the order, where the service team reviews them before installation.

## Stack

- Next.js 16 (App Router, TypeScript), one app, deployed on Vercel
- PostgreSQL on Neon, Prisma ORM 7 with `@prisma/adapter-neon` (pin all Prisma packages to `@7`)
- Photos: compressed in the browser, uploaded straight to Vercel Blob (client upload), URL saved in the database
- Plain CSS in `index.css` (no Tailwind)

## Structure

- `src/app/portal/...` - staff portal: quote list, create quote, place order, order detail and review
- `src/app/q/[token]/page.tsx` - customer wizard (client components, mobile first)
- `src/app/api/...` - route handlers; the customer side talks to data only through these
- `prisma/schema.prisma` - data model; `prisma.config.ts` - CLI connection; `src/lib/db.ts` - Prisma client
- Ported from the earlier Vite sketch: `ui.tsx`, `camera.tsx`, `capture.ts`, `data.ts`, `strings.ts`

## Data model

Customer → SalesQuote → SalesOrder (copied once from the accepted quote, `quoteId` like Business Central's "Quote No.") → Link → Submission → Photo. Quote and order fields follow Business Central API v2 (`salesQuote`, `salesOrder`). Link, Submission and Photo are new.

Statuses:
- Quote: DRAFT → SENT → ACCEPTED (locked)
- Order: OPEN → INFO_RECEIVED → READY → INSTALLED
- Link: SENT → OPENED → SUBMITTED (read-only), or REVOKED
- Submission: DRAFT → SUBMITTED → REVIEWED

## Rules that must not be broken

- The customer never writes to SalesOrder. Customer input goes into Submission and Photo; only staff change the order.
- The server resolves the order from the link token. Never trust a quote or order id sent by the browser.
- Tokens: `randomBytes(32).toString("base64url")`, unique, with an expiry. Check expiry and revocation on every customer request.
- The customer API returns only the fields the customer needs: never prices, internal notes or other customers' data.
- A quote is locked once ACCEPTED. All later changes happen on the order.
- Mark a link OPENED on the customer's first real action, not on page load (email scanners open links).
- Photos never pass through our API routes (Vercel's 4.5 MB request limit). Validate file type and size when issuing the upload token.

## Product decisions

- The link is sent at the order stage (after the quote is accepted). Greeting: "Thank you for choosing Unicontrol".
- Danish is the default language; English is an optional toggle.
- One link can be shared: the boss fills in machine details, the driver completes the checklist.
- Photos are required (no skip button). One photo per slot; a retake replaces it.
- No sign-in, no automatic emails or SMS, no real integration with the company's systems. Seeded fake data only.

## Conventions

- Small, working steps. Run `npm run lint` and `npx tsc --noEmit` before committing.
- Keep all user-facing text in `strings.ts`, in Danish and English.
- Secrets only in environment variables (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN`), never in code.
- No real customer data, names or prices in seed data or commits.
- Test the camera and upload flow on a real phone (iPhone HEIC and Android).
