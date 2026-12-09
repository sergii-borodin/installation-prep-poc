/**
 * All renameable content lives here.
 * Change labels freely. Keep the ids stable so answers stay attached
 * while someone is clicking through the sketch.
 * Nothing in this file is stored or sent.
 */

export type TriState = "yes" | "no" | "not-sure";

export type Audience = "customer" | "dealer";

/**
 * Fictional demo quote. A real link will be created from the quote
 * in the order portal and will carry that quote's reference.
 */
export type Quote = {
  ref: string;
  machine: string;
  tiltrotator: string;
  antenna: string;
  screen: string;
};

export const SAMPLE_QUOTE: Quote = {
  ref: "Q-DEMO-001",
  machine: "Small excavator with swing boom",
  tiltrotator: "Yes",
  antenna: "Cab roof",
  screen: "Large",
};

export function readLaunch(search: string): { quote: Quote; audience: Audience } {
  const params = new URLSearchParams(search);
  const ref = params.get("quote")?.trim();
  const audience = params.get("for") === "dealer" ? "dealer" : "customer";
  return {
    audience,
    quote: ref ? { ...SAMPLE_QUOTE, ref } : SAMPLE_QUOTE,
  };
}

/** Quote values are stored in English. Empty means the quote left it blank. */
export function parseTri(value: string): TriState | null {
  const normal = value.trim().toLowerCase();
  if (normal === "yes") return "yes";
  if (normal === "no") return "no";
  if (normal === "not sure" || normal === "not-sure") return "not-sure";
  return null;
}

/** Swing and midi still decide photos. The name comes from the quote. */
export function machineFlags(machine: string): { swingBoom: boolean; midi: boolean } {
  const name = machine.toLowerCase();
  return {
    swingBoom: name.includes("swing"),
    midi: name.includes("midi"),
  };
}

export const quoteFieldIds = ["machine", "tiltrotator", "antenna", "screen"] as const;
export type QuoteFieldId = (typeof quoteFieldIds)[number];

export function filledQuoteFields(quote: Quote): { id: QuoteFieldId; value: string }[] {
  return quoteFieldIds.flatMap((id) => {
    const value = quote[id].trim();
    return value ? [{ id, value }] : [];
  });
}

export type AttachmentId = "tiltrotator" | "quickCoupler" | "oldSystem";

/** Quick coupler is collected, and it does not add a photo. */
export function defaultAttachments(): Record<AttachmentId, TriState> {
  return {
    tiltrotator: "not-sure",
    quickCoupler: "not-sure",
    oldSystem: "not-sure",
  };
}

export type PhotoId =
  | "rotation-sensor"
  | "side"
  | "swing-joint"
  | "tiltrotator"
  | "bucket"
  | "old-cab"
  | "rear";

export type PhotoWhen =
  | "always"
  | "swing-boom"
  | "tiltrotator"
  | "no-tiltrotator"
  | "old-system"
  | "midi";

export type PhotoShape = "wide" | "standard";

export type ReasonKey =
  | "swingBoom"
  | "tiltYes"
  | "tiltNo"
  | "tiltNotSure"
  | "oldSystem"
  | "midi";

export type PhotoRule = {
  id: PhotoId;
  when: PhotoWhen;
  shape: PhotoShape;
  /** The sensor photo is asked first and marked Needed. */
  needed?: boolean;
  /** Drop a matching file in public/examples. A missing file shows a placeholder. */
  example?: string;
};

export const photoRules: PhotoRule[] = [
  {
    id: "rotation-sensor",
    when: "tiltrotator",
    shape: "standard",
    needed: true,
    example: "/examples/rotation-sensor.jpg",
  },
  {
    id: "side",
    when: "always",
    shape: "wide",
    example: "/examples/side.jpg",
  },
  {
    id: "swing-joint",
    when: "swing-boom",
    shape: "standard",
    example: "/examples/swing-joint.jpg",
  },
  {
    id: "tiltrotator",
    when: "tiltrotator",
    shape: "standard",
    example: "/examples/tiltrotator.jpg",
  },
  {
    id: "bucket",
    when: "no-tiltrotator",
    shape: "standard",
    example: "/examples/bucket.jpg",
  },
  {
    id: "old-cab",
    when: "old-system",
    shape: "standard",
    example: "/examples/old-cab.jpg",
  },
  {
    id: "rear",
    when: "midi",
    shape: "wide",
    example: "/examples/rear.jpg",
  },
];

export type PhotoRequest = {
  id: PhotoId;
  shape: PhotoShape;
  example?: string;
  needed?: boolean;
  reason?: ReasonKey;
};

export function photosFor(input: {
  swingBoom: boolean;
  midi: boolean;
  tiltrotator: TriState;
  oldSystem: TriState;
}): PhotoRequest[] {
  return photoRules
    .filter((rule) => ruleApplies(rule, input))
    .map((rule) => ({
      id: rule.id,
      shape: rule.shape,
      example: rule.example,
      needed: rule.needed,
      reason: reasonFor(rule, input.tiltrotator),
    }));
}

function ruleApplies(
  rule: PhotoRule,
  input: { swingBoom: boolean; midi: boolean; tiltrotator: TriState; oldSystem: TriState },
): boolean {
  switch (rule.when) {
    case "always":
      return true;
    case "swing-boom":
      return input.swingBoom;
    case "tiltrotator":
      return input.tiltrotator === "yes";
    case "no-tiltrotator":
      return input.tiltrotator !== "yes";
    case "old-system":
      return input.oldSystem === "yes";
    case "midi":
      return input.midi;
    default: {
      const neverWhen: never = rule.when;
      return neverWhen;
    }
  }
}

function reasonFor(rule: PhotoRule, tiltrotator: TriState): ReasonKey | undefined {
  switch (rule.when) {
    case "always":
      return undefined;
    case "swing-boom":
      return "swingBoom";
    case "tiltrotator":
      return rule.needed ? undefined : "tiltYes";
    case "no-tiltrotator":
      return tiltrotator === "no" ? "tiltNo" : "tiltNotSure";
    case "old-system":
      return "oldSystem";
    case "midi":
      return "midi";
    default: {
      const neverWhen: never = rule.when;
      return neverWhen;
    }
  }
}

export type MissingId = "year" | "where" | "who" | "week" | "tiltBrand";
export type WhereOption = "yard" | "site" | "dealer";

export type MissingField =
  | { id: Exclude<MissingId, "where">; kind: "number" | "text" | "week" }
  | { id: "where"; kind: "choice"; options: WhereOption[] };

/**
 * Sales-gap questions. Each phone shows 2 or 3 of these, chosen on load,
 * so a table of colleagues does not all see the same form.
 */
export const missingFieldPool: MissingField[] = [
  { id: "year", kind: "number" },
  { id: "where", kind: "choice", options: ["yard", "site", "dealer"] },
  { id: "who", kind: "text" },
  { id: "week", kind: "week" },
  { id: "tiltBrand", kind: "text" },
];

export function pickMissingFields(): MissingField[] {
  const count = Math.random() < 0.5 ? 2 : 3;
  const shuffled = [...missingFieldPool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = shuffled[i];
    shuffled[i] = shuffled[j] ?? current;
    shuffled[j] = current;
  }
  const picked = new Set(shuffled.slice(0, count).map((field) => field.id));
  return missingFieldPool.filter((field) => picked.has(field.id));
}

export function weekParts(value: string): { week: number; year: string } | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match?.[1] || !match[2]) return null;
  return { year: match[1], week: Number(match[2]) };
}

export const checklistIds = ["battery", "fuel", "cab", "parked"] as const;
export type ChecklistId = (typeof checklistIds)[number];

export const nextStepIds = ["kit", "briefing", "date"] as const;
export type NextStepId = (typeof nextStepIds)[number];

/** Sales has not decided the offer. Do not add an amount here. */
export const INCENTIVE_TEXT =
  "Complete this before your installation and get a discount on it.";

/**
 * Paste a form URL to show "What's missing in this sketch?" on the last screen.
 * Leave it empty to hide that button.
 */
export const FEEDBACK_URL: string = "";
