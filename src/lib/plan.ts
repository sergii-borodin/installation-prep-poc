// Builds the customer's form for one order (CLAUDE.md "Customer questions").
// Runs on the server only: it reads the order decisions, which never leave
// the server. The browser gets the Plan, which holds only machine facts,
// which questions apply and the photo list.
import "server-only";
import { photosForDecisions, type Plan } from "@/app/lib/data";

export type OrderForPlan = {
  number: string;
  customer: { displayName: string };
  // Order decisions: used here, never copied into the Plan.
  tiltrotator: boolean;
  swingBoom: boolean;
  // Machine facts: null means unknown, so the customer is asked.
  brand: string | null;
  model: string | null;
  operatingWeight: number | null;
  year: number | null;
  acOnRoof: boolean | null;
  tiltrotatorBrand: string | null;
  machineLocation: string | null;
  installationWeek: string | null;
};

// Weeks offered for installation: from two weeks ahead, for about four months.
const FIRST_WEEK_AHEAD = 2;
const WEEKS_OFFERED = 16;

/** The installation weeks that can be picked: 16 weeks, starting two weeks ahead. */
export function weekOptions(now: Date): string[] {
  return Array.from({ length: WEEKS_OFFERED }, (_, i) =>
    isoWeek(new Date(now.getTime() + (FIRST_WEEK_AHEAD + i) * 7 * DAY)),
  );
}

export function buildPlan(order: OrderForPlan, now: Date): Plan {
  return {
    ref: order.number,
    company: order.customer.displayName,
    known: {
      brand: order.brand,
      model: order.model,
      operatingWeight: order.operatingWeight,
      year: order.year,
      acOnRoof: order.acOnRoof,
      tiltrotatorBrand: order.tiltrotator ? order.tiltrotatorBrand : null,
    },
    askTiltrotatorBrand: order.tiltrotator,
    askMachineLocation: order.machineLocation === null,
    askInstallationWeek: order.installationWeek === null,
    weekOptions: weekOptions(now),
    photos: photosForDecisions({
      tiltrotator: order.tiltrotator,
      swingBoom: order.swingBoom,
    }),
  };
}

const DAY = 24 * 60 * 60 * 1000;

/** ISO 8601 week, e.g. "2027-W03". Weeks start on Monday; week 1 holds the first Thursday. */
function isoWeek(date: Date): string {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday); // Thursday of this week
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / DAY + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
