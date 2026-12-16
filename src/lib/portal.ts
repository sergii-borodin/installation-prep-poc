// Data for the staff portal. Staff see everything about an order, including
// the order decisions, the internal note and the on-site phone number.
import "server-only";
import { db } from "@/lib/db";
import type { SubmittedAnswers } from "@/lib/answers";

/** Machine facts a customer can answer and staff can apply to the order. */
export const FACT_FIELDS = [
  "brand",
  "model",
  "operatingWeight",
  "year",
  "acOnRoof",
  "tiltrotatorBrand",
  "machineLocation",
  "installationWeek",
] as const;
export type FactField = (typeof FACT_FIELDS)[number];
export type FactValue = string | number | boolean | null;

export function listOrders() {
  return db.salesOrder.findMany({
    orderBy: { number: "desc" },
    select: {
      number: true,
      status: true,
      brand: true,
      model: true,
      updatedAt: true,
      customer: { select: { displayName: true } },
      links: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, submission: { select: { status: true } } },
      },
    },
  });
}

export function getOrder(number: string) {
  return db.salesOrder.findUnique({
    where: { number },
    include: {
      customer: true,
      links: {
        orderBy: { createdAt: "desc" },
        include: {
          submission: {
            include: { photos: { orderBy: { createdAt: "asc" }, include: { measurement: true } } },
          },
        },
      },
    },
  });
}

export type PortalOrder = NonNullable<Awaited<ReturnType<typeof getOrder>>>;
export type PortalSubmission = NonNullable<PortalOrder["links"][number]["submission"]>;

/** The submission to review: the newest one that was sent. */
export function sentSubmission(order: PortalOrder): PortalSubmission | null {
  for (const link of order.links) {
    const submission = link.submission;
    if (submission && submission.status !== "DRAFT") return submission;
  }
  return null;
}

/** The fields that apply to this order (tiltrotator brand only with a tiltrotator). */
export function factFields(order: { tiltrotator: boolean }): FactField[] {
  return FACT_FIELDS.filter((field) => field !== "tiltrotatorBrand" || order.tiltrotator);
}

export function orderValue(order: PortalOrder, field: FactField): FactValue {
  return order[field];
}

/** What the customer answered for a field; null when they were not asked. */
export function answerValue(answers: SubmittedAnswers, field: FactField): FactValue {
  switch (field) {
    case "machineLocation":
      return answers.machineLocation;
    case "installationWeek":
      return answers.installationWeek;
    default:
      return answers.machine[field] ?? null;
  }
}

/** Facts still missing on the order; the order can be READY only when this is empty. */
export function missingFacts(order: PortalOrder): FactField[] {
  return factFields(order).filter((field) => {
    const value = order[field];
    return value === null || value === "";
  });
}

/** The photo staff measure the boom and stick on. */
export const MEASURE_SLOT = "side-left";

export function measurePhoto(submission: PortalSubmission | null) {
  return submission?.photos.find((photo) => photo.slot === MEASURE_SLOT) ?? null;
}
