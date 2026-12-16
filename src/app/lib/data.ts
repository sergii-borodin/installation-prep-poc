/**
 * The standard customer questions, option lists and photo rules
 * (CLAUDE.md "Customer questions"). Labels live in i18n/strings.ts.
 * This file is shared by server and browser: it must never hold order
 * decisions, prices or anything the customer may not see.
 */

export type YesNo = "yes" | "no";
export type TriState = "yes" | "no" | "not-sure";
export type Audience = "customer" | "dealer";
export type MachineLocation = "YARD" | "SITE" | "DEALER";

export const machineLocations: MachineLocation[] = ["YARD", "SITE", "DEALER"];

export function readAudience(search: string): Audience {
  return new URLSearchParams(search).get("for") === "dealer"
    ? "dealer"
    : "customer";
}

// ---------------------------------------------------------------------------
// Option lists. "Other – write it" is added by the form, always last.

export const brands = [
  "Volvo",
  "CAT",
  "Komatsu",
  "Hitachi",
  "JCB",
  "Liebherr",
  "Kubota",
  "Takeuchi",
  "Develon",
  "Hyundai",
  "Kobelco",
  "Case",
  "Yanmar",
  "Wacker Neuson",
];

/** A few common models per brand. Full lists belong in the real system. */
export const modelsByBrand: Record<string, string[]> = {
  Volvo: ["ECR88D", "EC140E", "EC220E", "EW160E"],
  CAT: ["308 CR", "313", "320", "M318", "D6"], // D6 is a dozer: see isCatD6
  Komatsu: ["PC138US", "PC210LC", "PW160"],
  Hitachi: ["ZX85US", "ZX135US", "ZX210LC"],
  JCB: ["86C-2", "131X", "220X"],
  Liebherr: ["R 914", "R 920", "A 916"],
  Kubota: ["KX060-5", "KX080-4"],
  Takeuchi: ["TB290", "TB2150R"],
  Develon: ["DX140LCR", "DX225LC"],
  Hyundai: ["HX145A LCR", "HX220A"],
  Kobelco: ["SK75SR", "SK140SRLC"],
  Case: ["CX145D SR", "CX210D"],
  Yanmar: ["SV100", "B95W"],
  "Wacker Neuson": ["ET90", "EW100"],
};

export const tiltrotatorBrands = ["Engcon", "Rototilt", "Steelwrist"];

// ---------------------------------------------------------------------------
// Photos. Chosen from the order decisions (on the server) and, for the
// Cat D6 dozer, from the brand and model picked in the lists. Never by
// matching words in free text.

export type PhotoId =
  | "rotation-sensor"
  | "side-left"
  | "side-right"
  | "cab-roof"
  | "swing-joint"
  | "tiltrotator-plate"
  | "power-point"
  | "d6-connector";

export type PhotoShape = "wide" | "standard";

type PhotoWhen = "always" | "tiltrotator" | "swing-boom" | "cat-d6";

export type PhotoRequest = {
  id: PhotoId;
  shape: PhotoShape;
  /**
   * Example picture in public/examples: simple drawings that show what to
   * frame. Replace one with a real photo (same name, any image type) when
   * there is a good one. A missing file shows a placeholder.
   */
  example?: string;
  /** Excavator parts: not asked when the machine is a Cat D6 dozer. */
  excavatorOnly?: boolean;
  /** Only photos added by the customer's own answer say why. */
  becauseCatD6?: boolean;
};

const photoRules: { when: PhotoWhen; photo: PhotoRequest }[] = [
  {
    when: "tiltrotator",
    photo: { id: "rotation-sensor", shape: "standard", example: "/examples/rotation-sensor.svg", excavatorOnly: true },
  },
  { when: "always", photo: { id: "side-left", shape: "wide", example: "/examples/side-left.svg" } },
  { when: "always", photo: { id: "side-right", shape: "wide", example: "/examples/side-right.svg" } },
  { when: "always", photo: { id: "cab-roof", shape: "standard", example: "/examples/cab-roof.svg" } },
  {
    when: "swing-boom",
    photo: { id: "swing-joint", shape: "standard", example: "/examples/swing-joint.svg", excavatorOnly: true },
  },
  {
    when: "tiltrotator",
    photo: { id: "tiltrotator-plate", shape: "standard", example: "/examples/tiltrotator-plate.svg", excavatorOnly: true },
  },
  { when: "always", photo: { id: "power-point", shape: "standard", example: "/examples/power-point.svg" } },
  {
    when: "cat-d6",
    photo: { id: "d6-connector", shape: "standard", example: "/examples/d6-connector.svg", becauseCatD6: true },
  },
];

/** The Cat D6 dozer, picked from the brand and model lists (not typed as "Other"). */
export function isCatD6(machine: { brand: string; model: string }): boolean {
  return machine.brand === "CAT" && machine.model === "D6";
}

/**
 * Server only in practice: it takes the order decisions. The browser gets
 * the result in the Plan, and adjusts it for a Cat D6 itself.
 */
export function photosForDecisions(decisions: {
  tiltrotator: boolean;
  swingBoom: boolean;
}): PhotoRequest[] {
  return photoRules
    .filter((rule) => {
      switch (rule.when) {
        case "always":
          return true;
        case "tiltrotator":
          return decisions.tiltrotator;
        case "swing-boom":
          return decisions.swingBoom;
        case "cat-d6":
          return false;
        default: {
          const never: never = rule.when;
          return never;
        }
      }
    })
    .map((rule) => rule.photo);
}

/** The photo for the Cat D6 dozer's connector, added by the customer's answer. */
export const catD6Photos = photoRules.filter((rule) => rule.when === "cat-d6").map((rule) => rule.photo);

/**
 * The photos to ask for: the plan's photos, or for a Cat D6 the same without
 * the excavator parts and with the armrest connector.
 */
export function photosFor(plan: Plan, machine: { brand: string; model: string }): PhotoRequest[] {
  if (!isCatD6(machine)) return plan.photos;
  return [...plan.photos.filter((photo) => !photo.excavatorOnly), ...catD6Photos];
}

// ---------------------------------------------------------------------------
// The plan: everything the browser needs to show this order's form.
// Built on the server from the order (src/lib/plan.ts). Holds the machine
// facts sales knew, which questions apply, and the photo list. Never the
// order decisions themselves.

export type Plan = {
  ref: string; // order number: used in photo paths, not shown to the customer
  company: string; // the customer's own company name, shown in the header
  known: {
    brand: string | null;
    model: string | null;
    operatingWeight: number | null;
    year: number | null;
    acOnRoof: boolean | null;
    tiltrotatorBrand: string | null;
  };
  askTiltrotatorBrand: boolean;
  askMachineLocation: boolean;
  askInstallationWeek: boolean;
  /** ISO weeks the customer may pick, e.g. "2027-W03". Computed on the server. */
  weekOptions: string[];
  photos: PhotoRequest[];
};

// ---------------------------------------------------------------------------
// Answers: what the customer fills in. Known values start pre-filled.
// Everything is a string while editing; the server parses it when saving.

export const checklistIds = ["battery", "fuel", "cab", "parked"] as const;
export type ChecklistId = (typeof checklistIds)[number];

export type Answers = {
  brand: string;
  model: string;
  operatingWeight: string;
  year: string;
  acOnRoof: YesNo | "";
  tiltrotatorBrand: string;
  oldSystem: TriState | "";
  machineLocation: MachineLocation | "";
  installationWeek: string;
  contactName: string;
  contactPhone: string;
  checklist: Record<ChecklistId, boolean>;
  filledBy: string; // first name of whoever sends the form; may differ from the contact
};

export function initialAnswers(plan: Plan): Answers {
  const { known } = plan;
  return {
    brand: known.brand ?? "",
    model: known.model ?? "",
    operatingWeight: known.operatingWeight?.toString() ?? "",
    year: known.year?.toString() ?? "",
    acOnRoof: known.acOnRoof === null ? "" : known.acOnRoof ? "yes" : "no",
    tiltrotatorBrand: known.tiltrotatorBrand ?? "",
    oldSystem: "",
    machineLocation: "",
    installationWeek: "",
    contactName: "",
    contactPhone: "",
    checklist: { battery: false, fuel: false, cab: false, parked: false },
    filledBy: "",
  };
}

/** Accepts "9,1" (Danish keyboards) and "9.1". */
export function parseWeight(value: string): number | null {
  const number = Number(value.trim().replace(",", "."));
  return Number.isFinite(number) && number >= 0.5 && number <= 150 ? number : null;
}

export function isYear(value: string): boolean {
  return /^(19[5-9]\d|20\d\d)$/.test(value.trim());
}

export function isPhone(value: string): boolean {
  return value.replace(/\D/g, "").length >= 8;
}

export type MissingKey =
  | "brand"
  | "model"
  | "operatingWeight"
  | "year"
  | "acOnRoof"
  | "tiltrotatorBrand"
  | "oldSystem"
  | "photos"
  | "machineLocation"
  | "installationWeek"
  | "contactName"
  | "contactPhone"
  | "filledBy";

/** What still blocks a step. Empty means the customer may go on. */
export function missingFor(
  step: number,
  plan: Plan,
  answers: Answers,
  takenPhotos: Set<string>,
): MissingKey[] {
  const missing: MissingKey[] = [];
  if (step === 1) {
    if (!answers.brand.trim()) missing.push("brand");
    if (!answers.model.trim()) missing.push("model");
    if (parseWeight(answers.operatingWeight) === null) missing.push("operatingWeight");
    if (!isYear(answers.year)) missing.push("year");
    if (!answers.acOnRoof) missing.push("acOnRoof");
    if (plan.askTiltrotatorBrand && !answers.tiltrotatorBrand.trim()) missing.push("tiltrotatorBrand");
    if (!answers.oldSystem) missing.push("oldSystem");
  }
  if (step === 2) {
    const photos = photosFor(plan, answers);
    if (photos.some((photo) => !takenPhotos.has(photo.id))) missing.push("photos");
  }
  if (step === 3) {
    if (plan.askMachineLocation && !answers.machineLocation) missing.push("machineLocation");
    if (plan.askInstallationWeek && !plan.weekOptions.includes(answers.installationWeek)) missing.push("installationWeek");
    if (!answers.contactName.trim()) missing.push("contactName");
    if (!isPhone(answers.contactPhone)) missing.push("contactPhone");
  }
  if (step === 4) {
    if (!answers.filledBy.trim()) missing.push("filledBy");
  }
  return missing;
}

export function weekParts(value: string): { week: number; year: string } | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match?.[1] || !match[2]) return null;
  return { year: match[1], week: Number(match[2]) };
}

export const nextStepIds = ["kit", "briefing", "date"] as const;
export type NextStepId = (typeof nextStepIds)[number];

/**
 * Paste a form URL or a mailto: link to show a feedback button on the
 * last screen. Leave it empty to hide that button.
 */
export const FEEDBACK_URL: string = "";
