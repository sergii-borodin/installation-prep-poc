// Checks what the browser sends before it is saved on a Submission.
// The browser is never trusted: every field is type-checked and length-capped,
// and the final answers are validated again against the order's plan.
import "server-only";
import {
  checklistIds,
  isPhone,
  isYear,
  machineLocations,
  missingFor,
  parseWeight,
  type Answers,
  type MachineLocation,
  type MissingKey,
  type Plan,
  type TriState,
  type YesNo,
} from "@/app/lib/data";

const MAX_TEXT = 120;

/**
 * Submission.answers while the customer is still filling in (status DRAFT):
 * the form exactly as typed, so a half-typed weight like "8," survives a reload.
 * Returns null when the body is not a form at all.
 */
export function readDraft(body: unknown): Answers | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;
  const checklist = (typeof input.checklist === "object" && input.checklist !== null
    ? input.checklist
    : {}) as Record<string, unknown>;

  return {
    brand: text(input.brand),
    model: text(input.model),
    operatingWeight: text(input.operatingWeight),
    year: text(input.year),
    acOnRoof: oneOf<YesNo>(input.acOnRoof, ["yes", "no"]),
    tiltrotatorBrand: text(input.tiltrotatorBrand),
    oldSystem: oneOf<TriState>(input.oldSystem, ["yes", "no", "not-sure"]),
    machineLocation: oneOf<MachineLocation>(input.machineLocation, machineLocations),
    installationWeek: text(input.installationWeek),
    contactName: text(input.contactName),
    contactPhone: text(input.contactPhone),
    checklist: Object.fromEntries(
      checklistIds.map((id) => [id, checklist[id] === true]),
    ) as Answers["checklist"],
    filledBy: text(input.filledBy),
  };
}

/**
 * Submission.answers once sent (status SUBMITTED and later): typed values
 * that staff compare with the order. The phone number lives only here.
 */
export type SubmittedAnswers = {
  machine: {
    brand: string;
    model: string;
    operatingWeight: number; // tonnes
    year: number;
    acOnRoof: boolean;
    tiltrotatorBrand: string | null; // null when the order has no tiltrotator
  };
  oldSystem: TriState;
  machineLocation: MachineLocation | null; // null when the order already had it
  installationWeek: string | null; // null when the order already had it
  contact: { firstName: string; phone: string }; // who meets the technician
  checklist: Answers["checklist"];
  filledBy?: string; // first name of who sent the form; missing in answers sent before it was asked
};

/** Validates the whole form for sending. Photos are checked in the submit route. */
export function readSubmission(
  plan: Plan,
  answers: Answers,
): { ok: true; value: SubmittedAnswers } | { ok: false; missing: MissingKey[] } {
  const noPhotos = new Set<string>();
  const missing = [
    ...missingFor(1, plan, answers, noPhotos),
    ...missingFor(3, plan, answers, noPhotos),
    ...missingFor(4, plan, answers, noPhotos),
  ];
  const weight = parseWeight(answers.operatingWeight);
  if (missing.length > 0 || weight === null || !isYear(answers.year) || !isPhone(answers.contactPhone)) {
    return { ok: false, missing };
  }

  return {
    ok: true,
    value: {
      machine: {
        brand: answers.brand.trim(),
        model: answers.model.trim(),
        operatingWeight: Math.round(weight * 10) / 10,
        year: Number(answers.year.trim()),
        acOnRoof: answers.acOnRoof === "yes",
        tiltrotatorBrand: plan.askTiltrotatorBrand ? answers.tiltrotatorBrand.trim() : null,
      },
      oldSystem: answers.oldSystem as TriState,
      machineLocation: plan.askMachineLocation ? (answers.machineLocation as MachineLocation) : null,
      installationWeek: plan.askInstallationWeek ? answers.installationWeek : null,
      contact: { firstName: answers.contactName.trim(), phone: answers.contactPhone.trim() },
      checklist: answers.checklist,
      filledBy: answers.filledBy.trim(),
    },
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.slice(0, MAX_TEXT) : "";
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | "" {
  return allowed.includes(value as T) ? (value as T) : "";
}
