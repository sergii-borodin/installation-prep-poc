# Installation prep prototype

Proof of concept, built in a 7-day internship sprint (demo on 17 December 2026). Not production code: keep it simple, readable and easy to hand over to the company's IT team.

Goal: every installation done in one day, because everything is known and checked before the installer arrives.

## What it does

Staff create an order in a fake order portal and create a unique link for it. A staff member sends the link personally. The customer opens it on a phone, with no login, confirms what sales already knows, answers only what the order is missing, takes guided photos and completes a readiness checklist. The answers are saved as a submission on the order. The service team reviews the submission and applies the answers they accept to the order before installation.

Quotes are out of scope: the prototype starts at the order. In the real process the order comes from an accepted quote in Business Central. Everything sales learned at the quote stage (order decisions and machine facts) arrives as values on the order; the seed data plays that role.

## Stack

- Next.js 16 (App Router, TypeScript), one app, deployed on Vercel
- PostgreSQL on Neon, Prisma ORM 7 with `@prisma/adapter-neon` (pin all Prisma packages to `@7`)
- Photos: compressed in the browser (JPEG, 1600 px), uploaded straight to a **private** Vercel Blob store (client upload), pathname saved in the database; shown only through a route that checks the link (`/api/prep/[token]/photos/[slot]`)
- Plain CSS in `src/app/globals.css` (no Tailwind)

## Structure

- `/` redirects to `/portal` (set in `next.config.ts`)
- `src/app/portal/...` - staff portal (English only): order list, create order, order detail with links (create, copy, copy a ready email in Danish or English, revoke), the review (apply answers, mark reviewed, ready, installed) and the cable section; `orders/[number]/measure` is the measuring tool (see "Cable lengths"). Server actions in `actions.ts`, staff text in `text.ts`, queries in `src/lib/portal.ts`; photos for staff come through `/portal/photos/[id]`
- `src/proxy.ts` + `src/lib/staff-auth.ts` - lock `/portal` with one shared password (HTTP Basic). Every server action and the staff photo route check it again
- `src/app/prep/[token]/page.tsx` - customer wizard (server page that reads the token, then client components, mobile first)
- `src/lib/cables.ts` (cable kits by weight), `src/lib/measure.ts` (measuring math and input check, shared by browser and server)
- `src/app/components/` - `Wizard.tsx`, `ui.tsx`, `camera.tsx` (ported from the earlier Vite sketch)
- `src/app/lib/` - `data.ts` (questions, option lists, photo rules), `capture.ts` (photo framing)
- `src/app/i18n/` - `strings.ts` (all text, Danish and English), `i18n.tsx` (language context)
- `src/app/api/...` - route handlers; the customer side talks to data only through these
- `prisma/schema.prisma` - data model; `prisma.config.ts` - CLI connection; `src/lib/db.ts` - Prisma client
- `scripts/` - command-line shortcuts for testing (the portal does the same for staff):
  - `npm run order:create -- --system 3D --screen 10 --antenna roof --tiltrotator yes --swing-boom no [--brand CAT --model 320 ...] [--customer "Name"]` creates one order and prints its link (the seed would wipe everything)
  - `npm run order:reset -- SO-1001` puts an order back to "link sent, nothing answered" and deletes its photos
  - `npm run mark:pdf` writes `public/measuring-mark.pdf` (the printable measuring mark, text from `strings.ts`); run it after changing the mark text

## Data model

Customer → SalesOrder → Link → Submission → Photo → Measurement. Customer and order fields follow Business Central API v2 (`customer`, `salesOrder`); the order `number` is the reference staff use; the customer app shows the customer's company name instead. Link, Submission, Photo and Measurement are new. Measurement belongs to the left-side photo and is written only by staff.

The order holds two kinds of machine fields, all structured (no free-text machine description):
- **Order decisions**, required when the order is created: system type, screen, antenna position, tiltrotator, swing boom. See "Order decisions".
- **Machine facts**, nullable: brand, model, operating weight, year, AC on roof, tiltrotator brand, machine location, installation week. Empty (null) means sales did not know it.

Statuses:
- Order: OPEN → INFO_RECEIVED → READY → INSTALLED
- Link: SENT → OPENED → SUBMITTED (read-only), or REVOKED
- Submission: DRAFT → SUBMITTED → REVIEWED

How customer answers reach the order:
1. The customer's answers and photos are saved only in Submission and Photo.
2. When the customer submits, the server sets the link to SUBMITTED and the order to INFO_RECEIVED. That status change is the only order change a customer action causes.
3. Staff open the order, compare each answer with the order's current value, and apply the ones they accept. Applying copies them to the order; photos and checklist answers stay on the submission.
4. Staff mark the submission REVIEWED and, when nothing is missing, the order READY.

## Order decisions

Decided by sales at the quote stage and fixed when the order is created. They set the price and they shape the installation. After the order exists they are not negotiated or changed through the customer app.

| Decision | Options |
|---|---|
| System type | 2D / 3D |
| Screen | 8″ / 10″ |
| Antenna position | Cab roof / Counterweight |
| Tiltrotator | Yes / No |
| Swing boom | Yes / No |

- Required in the database and in the portal's create-order form (not null).
- Never sent to the customer app, not even read-only. The server uses them to choose the customer's questions and photos and sends only the resulting list.
- If the machine turns out different (for example the photos show no tiltrotator), staff see it during review and handle it outside the app.

## Customer questions

The questions are standard and defined in code (`data.ts`), not per order and not in the portal. The server builds each customer's list from the order: the order decisions choose which questions and photos apply, and each machine fact sets its question's state.

| State | When | Customer sees | Customer can change it |
|---|---|---|---|
| Known | Sales noted the fact | The value, pre-filled, "Please check" | Yes. A change is saved as an answer for staff to review |
| Ask | The order has no value | An empty question | Yes |

No random choice of questions: the same order always gives the same form, so everyone who opens a shared link sees the same questions. Variety in the demo comes from seed orders that are complete to different degrees.

Choice lists put "Other – write it" last and allow free text when chosen.

### Step 1: Machine

| Question | Answer | Notes |
|---|---|---|
| Brand | Common brands + Other | Volvo, CAT, Komatsu, Hitachi, JCB, Liebherr, Kubota, Takeuchi, Develon, Hyundai, Kobelco, Case, Yanmar, Wacker Neuson |
| Model | A few models for the chosen brand + Other | Short lists only; full lists belong in the real system |
| Operating weight | Tonnes (number, one decimal) | |
| Year | Year | |
| AC unit on the cab roof | Yes / No | Affects antenna and mount placement |
| Tiltrotator brand | Engcon, Rototilt, Steelwrist + Other | Only if the order's tiltrotator = Yes |
| Old machine-control system fitted | Yes / No / Not sure | Not on the order; always asked |

Yes / No / Not sure questions start empty, not on "Not sure", so an unanswered question is never mistaken for an answer.

### Step 2: Photos

Chosen on the server from the order decisions, plus the customer's brand and model choice for the Cat D6 dozer; never by matching words in text. One photo per slot, a retake replaces it, no skip button. Each slot has an example drawing in `public/examples/`.

| Photo | What to show | Why | Asked when |
|---|---|---|---|
| Rotation sensor (shown first) | Where the cable comes out of the tiltrotator | | Order: tiltrotator = Yes |
| Whole machine, left side | The whole machine from straight to the side, about 10 m away, arm stretched forward, bucket on the ground | Staff measure boom and stick on it for cable lengths | Always |
| Whole machine, right side | The whole machine | | Always |
| Cab roof, from above | Roof and railing, with any AC unit, beacon or lights | Where the antennas go: roof, railing or mast | Always |
| Boom foot and swing joint | Side view | Where the boom and swing sensors go | Order: swing boom = Yes |
| Tiltrotator type plate | Readable close-up | Make, model and serial number (Engcon needs the serial) | Order: tiltrotator = Yes |
| Power point | Fuse box or power socket | 12 or 24 V, and where to take power from | Always |
| Connector under the armrest | The connector under the armrest | Connection point on this machine | Customer picks brand CAT, model D6 (dozer) |

For a Cat D6 the excavator photos (rotation sensor, boom foot, tiltrotator plate) are not asked. "D6" is in the CAT model list; a D6 typed as "Other" does not count.

### Cable lengths

The cable kit is chosen by the order's operating weight, rounded to whole tonnes (`cables.ts`): 9990164 (0–5 t), 9990163 (6–12 t), 9990162 (13–20 t), 9990161 (21–35 t). No weight: no kit yet; above 35 t: no standard kit.

Staff measure the boom and stick pin to pin on the left-side photo, in the portal. The scale comes from either:
- the printed measuring mark (a black square, 180 mm outer edge). It is one PDF for every customer (`public/measuring-mark.pdf`): staff attach it to the email with the customer link (the portal's "Copy email" text mentions it), and the customer app links to it under the left-side photo. The customer prints it and tapes it on the boom, one edge along the boom. Staff click its 4 corners in order around the square, from any corner. If its sides differ more than 15%, the page warns (photo at an angle, or corners clicked out of order).
- two points with a known length, typed in metres (for example the track length). A track reference reads about 10% short, because the tracks are nearer the camera than the boom.

The clicked points are saved with the results, so a measurement can be reopened and checked. For a demo, a test order can have real lengths set in the database (SO-1007: its photo is a drawing of known size); only then the page offers "Show real lengths" and shows how far off the photo measurement is. They are never entered in the app. Not built: a model table of spec lengths, automatic mark detection, and a check of each cable against the lengths (needs the cable-to-sensor mapping).

### Step 3: Installation and readiness

| Question | Answer | Asked when |
|---|---|---|
| Where is the machine during installation? | Our yard / On a site / At a dealer | If the order has no value |
| Who meets the technician? | First name and phone number, both required | Always |
| Preferred installation week | Week picker | If the order has no installation week |
| Readiness checklist | Battery charged; fuel tank filled; cab cleared of tools and loose items; machine parked on firm ground, easy to reach | Always |

The phone number is personal data: it is saved only on the submission, shown only to staff, and never put in seed data or commits.

### Step 4: Summary and what happens next

Shows the summary of answers and photos; the person who meets the technician has its own block, so it is not read as the person filling in. One question: "Who filled in the form?" (first name, required), because a shared link can be filled in by someone other than the contact. Then "Send".

### Seed orders (fictional)

1. Sales knew almost everything: the customer only checks values and takes photos.
2. Partly known: brand and weight known; model, year, AC and location missing.
3. Only the order decisions set: every machine question asked.
4. Already submitted, waiting for staff review.

The seed orders vary the order decisions too (with and without tiltrotator and swing boom), so the photo list differs between links.

## Rules that must not be broken

- The customer never writes to SalesOrder. Customer input goes into Submission and Photo; only staff change the order.
- The server resolves the order from the link token. Never trust an order id sent by the browser.
- Tokens: `randomBytes(32).toString("base64url")`, unique, with an expiry. Check expiry and revocation on every customer request.
- The customer API returns only the fields the customer needs: never prices, order decisions, internal notes or other customers' data.
- Mark a link OPENED on the customer's first real action, not on page load (email scanners open links).
- Photos never pass through our API routes (Vercel's 4.5 MB request limit). Validate file type and size when issuing the upload token.

## Product decisions

- The link is sent once the order exists. Greeting: "Thank you for choosing Unicontrol".
- Price is settled when the order is created. The customer app never mentions price or a discount.
- Danish is the default language; English is an optional toggle.
- One link can be shared: the boss fills in machine details, the driver completes the checklist.
- Photos are required (no skip button). One photo per slot; a retake replaces it.
- No sign-in, no automatic emails or SMS, no real integration with the company's systems. Seeded fake data only.

## Next.js 16 notes

- Read the guide in `node_modules/next/dist/docs/` before using a Next API (see `AGENTS.md`): APIs differ from older versions.
- Cache Components is on. Wrap database reads in `<Suspense>`; do not use `"use cache"` for order or customer data, which must be fresh.
- Client components still render once on the server: no `window`, `navigator` or `document` during render. Read URL parameters from `params` and `searchParams` in the server page and pass them down.
- Time-based values are computed on the server and passed down, so server and browser render the same thing.

## Conventions

- Small, working steps. Run `npm run lint` and `npx tsc --noEmit` before committing.
- Keep all customer-facing text in `strings.ts`, in Danish and English. The staff portal is English only; its text is in `src/app/portal/text.ts`.
- Secrets only in environment variables (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN`, `PORTAL_PASSWORD`, optional `PORTAL_USER`, default "staff"), never in code. Without `PORTAL_PASSWORD` the portal is open on localhost and closed (503) everywhere else. On Vercel the database variables carry the `INSTALLATION_PREP_DB_` prefix; the code accepts both names.
- No real customer data, names or prices in seed data or commits.
- Test the camera and upload flow on a real phone (iPhone HEIC and Android).
