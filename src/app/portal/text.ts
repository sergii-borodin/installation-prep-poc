// Text for the staff portal. The portal is English only; the customer app
// is Danish and English (src/app/i18n/strings.ts).
import type { FactField } from "@/lib/portal";

export const orderStatus = {
  OPEN: "Open",
  INFO_RECEIVED: "Info received",
  READY: "Ready",
  INSTALLED: "Installed",
} as const;

export const orderStatusHelp = {
  OPEN: "Waiting for the customer.",
  INFO_RECEIVED: "The customer sent their answers. Review them below.",
  READY: "Everything is known and checked. Ready for installation.",
  INSTALLED: "Installed.",
} as const;

export const linkStatus = {
  SENT: "Sent, not opened",
  OPENED: "Customer started",
  SUBMITTED: "Answers sent",
  REVOKED: "Revoked",
} as const;

export const submissionStatus = {
  DRAFT: "Filling in",
  SUBMITTED: "Waiting for review",
  REVIEWED: "Reviewed",
} as const;

export const decisionLabels = {
  systemType: "System",
  screen: "Screen",
  antennaPosition: "Antenna",
  tiltrotator: "Tiltrotator",
  swingBoom: "Swing boom",
} as const;

export const systemTypes = { TWO_D: "2D", THREE_D: "3D" } as const;
export const screens = { INCH_8: "8″", INCH_10: "10″" } as const;
export const antennaPositions = { CAB_ROOF: "Cab roof", COUNTERWEIGHT: "Counterweight" } as const;
export const locations = { YARD: "Customer's yard", SITE: "On a site", DEALER: "At a dealer" } as const;

export const factLabels: Record<FactField, string> = {
  brand: "Brand",
  model: "Model",
  operatingWeight: "Operating weight (t)",
  year: "Year",
  acOnRoof: "AC on cab roof",
  tiltrotatorBrand: "Tiltrotator brand",
  machineLocation: "Machine location",
  installationWeek: "Installation week",
};

export const checklistLabels = {
  battery: "Battery charged",
  fuel: "Fuel tank filled",
  cab: "Cab cleared",
  parked: "Parked on firm ground",
} as const;

export const oldSystemLabels = { yes: "Yes", no: "No", "not-sure": "Not sure" } as const;

/** Shows a fact the way staff read it; empty means not known. */
export function showFact(field: FactField, value: string | number | boolean | null): string {
  if (value === null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (field === "machineLocation" && value in locations) return locations[value as keyof typeof locations];
  if (field === "installationWeek" && typeof value === "string") {
    const match = /^(\d{4})-W(\d{2})$/.exec(value);
    if (match) return `Week ${Number(match[2])}, ${match[1]}`;
  }
  return String(value);
}

export function showDate(date: Date | null): string {
  if (!date) return "";
  return date.toLocaleString("en-GB", {
    timeZone: "Europe/Copenhagen",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
