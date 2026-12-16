"use server";
// Staff actions. Every action checks the staff password again (an action
// can be called from any page, not only under /portal) and re-reads the
// order from the database instead of trusting values from the form.
import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { SubmittedAnswers } from "@/lib/answers";
import { TRANSACTION_OPTIONS, db } from "@/lib/db";
import { nextNumber } from "@/lib/numbers";
import { lengths, readMeasurePoints, referenceMeters } from "@/lib/measure";
import {
  FACT_FIELDS,
  answerValue,
  getOrder,
  measurePhoto,
  missingFacts,
  sentSubmission,
  type FactField,
} from "@/lib/portal";
import { checkStaff } from "@/lib/staff-auth";

const DAY = 24 * 60 * 60 * 1000;
const LINK_DAYS = 30;

async function requireStaff() {
  if (checkStaff((await headers()).get("authorization")) !== "ok") throw new Error("Not allowed");
}

async function orderOrFail(number: string) {
  const order = await getOrder(number);
  if (!order) throw new Error(`No order ${number}`);
  return order;
}

const newLink = () => ({
  token: randomBytes(32).toString("base64url"),
  expiresAt: new Date(Date.now() + LINK_DAYS * DAY),
});

// ---------------------------------------------------------------------------
// Create order

export type CreateOrderState = { error: string | null };

export async function createOrder(_previous: CreateOrderState, form: FormData): Promise<CreateOrderState> {
  await requireStaff();
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim().slice(0, 120) : "";
  };
  const pick = <T extends string>(name: string, allowed: readonly T[]): T | null =>
    allowed.includes(text(name) as T) ? (text(name) as T) : null;

  const systemType = pick("systemType", ["TWO_D", "THREE_D"]);
  const screen = pick("screen", ["INCH_8", "INCH_10"]);
  const antennaPosition = pick("antennaPosition", ["CAB_ROOF", "COUNTERWEIGHT"]);
  const tiltrotator = pick("tiltrotator", ["yes", "no"]);
  const swingBoom = pick("swingBoom", ["yes", "no"]);
  if (!systemType || !screen || !antennaPosition || !tiltrotator || !swingBoom) {
    return { error: "Choose all five order decisions." };
  }

  const customerId = text("customerId");
  const newCustomer = text("newCustomer");
  if (!customerId && !newCustomer) return { error: "Choose a customer or type a new customer name." };

  const weightText = text("operatingWeight").replace(",", ".");
  const operatingWeight = weightText ? Number(weightText) : null;
  if (operatingWeight !== null && !(operatingWeight >= 0.5 && operatingWeight <= 150)) {
    return { error: "Operating weight must be between 0.5 and 150 tonnes." };
  }
  const yearText = text("year");
  if (yearText && !/^(19[5-9]\d|20\d\d)$/.test(yearText)) return { error: "Year must be between 1950 and 2099." };
  const week = text("installationWeek");
  if (week && !/^\d{4}-W\d{2}$/.test(week)) return { error: "Installation week looks wrong." };
  const ac = pick("acOnRoof", ["yes", "no"]);

  const order = await db.$transaction(async (tx) => {
    let customer = customerId
      ? await tx.customer.findUnique({ where: { id: customerId }, select: { id: true } })
      : null;
    if (!customer) {
      const used = await tx.customer.findMany({ select: { number: true } });
      customer = await tx.customer.create({
        data: { number: nextNumber(used.map((row) => row.number), "C-", 1001), displayName: newCustomer || "Customer" },
        select: { id: true },
      });
    }
    const used = await tx.salesOrder.findMany({ select: { number: true } });
    return tx.salesOrder.create({
      data: {
        number: nextNumber(used.map((row) => row.number), "SO-", 1001),
        customerId: customer.id,
        systemType,
        screen,
        antennaPosition,
        tiltrotator: tiltrotator === "yes",
        swingBoom: swingBoom === "yes",
        brand: text("brand") || null,
        model: text("model") || null,
        operatingWeight: operatingWeight === null ? null : Math.round(operatingWeight * 10) / 10,
        year: yearText ? Number(yearText) : null,
        acOnRoof: ac === null ? null : ac === "yes",
        tiltrotatorBrand: tiltrotator === "yes" ? text("tiltrotatorBrand") || null : null,
        machineLocation: pick("machineLocation", ["YARD", "SITE", "DEALER"] as const),
        installationWeek: week || null,
        internalNote: text("internalNote") || null,
        links: form.get("createLink") === "on" ? { create: newLink() } : undefined,
      },
      select: { number: true },
    });
  }, TRANSACTION_OPTIONS);

  redirect(`/portal/orders/${order.number}`);
}

// ---------------------------------------------------------------------------
// Links

export async function createLink(number: string) {
  await requireStaff();
  const order = await orderOrFail(number);
  await db.link.create({ data: { orderId: order.id, ...newLink() } });
  refresh();
}

export async function revokeLink(number: string, linkId: string) {
  await requireStaff();
  const order = await orderOrFail(number);
  await db.link.updateMany({
    where: { id: linkId, orderId: order.id, status: { in: ["SENT", "OPENED"] } },
    data: { status: "REVOKED", revokedAt: new Date() },
  });
  refresh();
}

// ---------------------------------------------------------------------------
// Review

/** Copies the chosen answers from the sent submission to the order. */
export async function applyAnswers(number: string, form: FormData) {
  await requireStaff();
  const order = await orderOrFail(number);
  const submission = sentSubmission(order);
  if (!submission) throw new Error("No sent answers to apply");
  const answers = submission.answers as SubmittedAnswers;

  const chosen = form.getAll("field").filter((field): field is FactField => FACT_FIELDS.includes(field as FactField));
  const data: Record<string, unknown> = {};
  for (const field of chosen) {
    if (field === "tiltrotatorBrand" && !order.tiltrotator) continue;
    const value = answerValue(answers, field);
    if (value !== null) data[field] = value;
  }
  if (Object.keys(data).length > 0) {
    await db.salesOrder.update({ where: { id: order.id }, data });
  }
  refresh();
}

export async function markReviewed(number: string) {
  await requireStaff();
  const order = await orderOrFail(number);
  const submission = sentSubmission(order);
  if (submission?.status === "SUBMITTED") {
    await db.submission.update({
      where: { id: submission.id },
      data: { status: "REVIEWED", reviewedAt: new Date() },
    });
  }
  refresh();
}

/** READY only when the answers are reviewed and no machine fact is missing. */
export async function markReady(number: string) {
  await requireStaff();
  const order = await orderOrFail(number);
  if (sentSubmission(order)?.status !== "REVIEWED" || missingFacts(order).length > 0) {
    throw new Error("Order is not ready yet");
  }
  await db.salesOrder.update({ where: { id: order.id }, data: { status: "READY" } });
  refresh();
}

export async function markInstalled(number: string) {
  await requireStaff();
  const order = await orderOrFail(number);
  if (order.status !== "READY") throw new Error("Only a ready order can be marked installed");
  await db.salesOrder.update({ where: { id: order.id }, data: { status: "INSTALLED" } });
  refresh();
}

// ---------------------------------------------------------------------------
// Measuring

/** Saves the boom and stick measured on the customer's left-side photo. */
export async function saveMeasurement(number: string, input: unknown) {
  await requireStaff();
  const order = await orderOrFail(number);
  const photo = measurePhoto(sentSubmission(order));
  if (!photo) throw new Error("No left-side photo to measure");
  const points = readMeasurePoints(input);
  if (!points) throw new Error("Measurement points look wrong");

  const { boom, stick } = lengths(points);
  const data = {
    points,
    reference: points.reference.kind,
    referenceMeters: referenceMeters(points.reference),
    boomMeters: Math.round(boom * 100) / 100,
    stickMeters: Math.round(stick * 100) / 100,
  };
  await db.measurement.upsert({
    where: { photoId: photo.id },
    create: { photoId: photo.id, ...data },
    update: data,
  });
  redirect(`/portal/orders/${order.number}#cables`);
}
