// Creates one order with a customer link, without touching other data
// (unlike the seed, which wipes everything). Prints the link to send.
//
//   npm run order:create -- --system 3D --screen 10 --antenna roof \
//     --tiltrotator yes --swing-boom no [machine facts] [--customer "Name"] [--days 30]
//
// The five order decisions are required, as in the real process.
// Machine facts are optional; leave one out and the customer is asked.
//   --brand CAT --model 320 --weight 21.5 --year 2019 --ac no
//   --tilt-brand Engcon --location yard|site|dealer --week 2027-W05
// No real phone numbers or prices here (CLAUDE.md).
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { APP_URL, db } from "./db";

const DAY = 24 * 60 * 60 * 1000;

const { values: args } = parseArgs({
  options: {
    system: { type: "string" },
    screen: { type: "string" },
    antenna: { type: "string" },
    tiltrotator: { type: "string" },
    "swing-boom": { type: "string" },
    brand: { type: "string" },
    model: { type: "string" },
    weight: { type: "string" },
    year: { type: "string" },
    ac: { type: "string" },
    "tilt-brand": { type: "string" },
    location: { type: "string" },
    week: { type: "string" },
    customer: { type: "string" },
    days: { type: "string" },
  },
});

function choose<T>(name: string, value: string | undefined, options: Record<string, T>): T {
  const key = value?.toLowerCase();
  if (key !== undefined && key in options) return options[key] as T;
  throw new Error(`--${name} must be one of: ${Object.keys(options).join(", ")}`);
}

function optional<T>(name: string, value: string | undefined, parse: (text: string) => T | null): T | null {
  if (value === undefined) return null;
  const parsed = parse(value);
  if (parsed === null) throw new Error(`--${name}: "${value}" is not valid`);
  return parsed;
}

const yesNo = { yes: true, no: false };

async function main() {
  // Order decisions: required.
  const systemType = choose("system", args.system, { "2d": "TWO_D", "3d": "THREE_D" } as const);
  const screen = choose("screen", args.screen, { "8": "INCH_8", "10": "INCH_10" } as const);
  const antennaPosition = choose("antenna", args.antenna, {
    roof: "CAB_ROOF",
    counterweight: "COUNTERWEIGHT",
  } as const);
  const tiltrotator = choose("tiltrotator", args.tiltrotator, yesNo);
  const swingBoom = choose("swing-boom", args["swing-boom"], yesNo);

  // Machine facts: optional.
  const operatingWeight = optional("weight", args.weight, (text) => {
    const number = Number(text.replace(",", "."));
    return number >= 0.5 && number <= 150 ? Math.round(number * 10) / 10 : null;
  });
  const year = optional("year", args.year, (text) => (/^(19[5-9]\d|20\d\d)$/.test(text) ? Number(text) : null));
  const acOnRoof = optional("ac", args.ac, (text) => (text === "yes" ? true : text === "no" ? false : null));
  const machineLocation = optional("location", args.location, (text) =>
    ({ yard: "YARD", site: "SITE", dealer: "DEALER" } as const)[text.toLowerCase() as "yard"] ?? null,
  );
  const installationWeek = optional("week", args.week, (text) => (/^\d{4}-W\d{2}$/.test(text) ? text : null));
  const days = optional("days", args.days, (text) => (Number(text) >= 1 && Number(text) <= 90 ? Number(text) : null)) ?? 30;
  if (args["tilt-brand"] && !tiltrotator) throw new Error("--tilt-brand needs --tiltrotator yes");

  const order = await db.$transaction(async (tx) => {
    const customer = await tx.customer.create({
      data: {
        number: await nextNumber(tx, "customer", "C-", 1001),
        displayName: args.customer ?? "Testkunde",
      },
    });
    return tx.salesOrder.create({
      data: {
        number: await nextNumber(tx, "salesOrder", "SO-", 1001),
        customerId: customer.id,
        systemType,
        screen,
        antennaPosition,
        tiltrotator,
        swingBoom,
        brand: args.brand ?? null,
        model: args.model ?? null,
        operatingWeight,
        year,
        acOnRoof,
        tiltrotatorBrand: args["tilt-brand"] ?? null,
        machineLocation,
        installationWeek,
        links: {
          create: {
            token: randomBytes(32).toString("base64url"),
            expiresAt: new Date(Date.now() + days * DAY),
          },
        },
      },
      select: { number: true, links: { select: { token: true, expiresAt: true } } },
    });
  }, { maxWait: 10_000, timeout: 20_000 });

  const link = order.links[0]!;
  console.log(`Created ${order.number} (${args.customer ?? "Testkunde"}).`);
  console.log(`Link (valid until ${link.expiresAt.toISOString().slice(0, 10)}):`);
  console.log(`  ${APP_URL}/prep/${link.token}`);
  console.log(`  Local: http://localhost:3000/prep/${link.token}`);
}

/** The next free number like SO-1005, after the highest one in use. */
async function nextNumber(
  tx: Parameters<Parameters<typeof db.$transaction>[0]>[0],
  table: "customer" | "salesOrder",
  prefix: string,
  first: number,
): Promise<string> {
  const rows =
    table === "customer"
      ? await tx.customer.findMany({ where: { number: { startsWith: prefix } }, select: { number: true } })
      : await tx.salesOrder.findMany({ where: { number: { startsWith: prefix } }, select: { number: true } });
  const used = rows.map((row) => Number(row.number.slice(prefix.length))).filter(Number.isFinite);
  return `${prefix}${Math.max(first - 1, ...used) + 1}`;
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
