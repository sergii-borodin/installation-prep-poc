// Standard installation kits and the cables in each, chosen by the
// machine's operating weight. From the installation team (December 2026).

export type CableKit = {
  number: string;
  /** Inclusive range in whole tonnes, as the table gives it. */
  fromTonnes: number;
  toTonnes: number;
  sensorCables: number[]; // M12 sensor cables, metres
  antennaCable: string;
};

export const CABLE_KITS: CableKit[] = [
  { number: "9990164", fromTonnes: 0, toTonnes: 5, sensorCables: [3, 3], antennaCable: "SMA–TNC, 4 m" },
  { number: "9990163", fromTonnes: 6, toTonnes: 12, sensorCables: [3, 4, 4, 6], antennaCable: "SMA–TNC, 4 m" },
  { number: "9990162", fromTonnes: 13, toTonnes: 20, sensorCables: [2, 3, 4, 7], antennaCable: "TNC–TNC, 6 m" },
  { number: "9990161", fromTonnes: 21, toTonnes: 35, sensorCables: [2, 3, 5, 7], antennaCable: "TNC–TNC, 6 m" },
];

/**
 * The kit for an operating weight. The table uses whole tonnes (0–5, 6–12, ...),
 * so the weight is rounded first: 5.4 t gets the 0–5 t kit, 5.6 t the 6–12 t kit.
 * Null when the weight is unknown or above 35 t (no standard kit).
 */
export function kitFor(operatingWeight: number | null): CableKit | null {
  if (operatingWeight === null) return null;
  const tonnes = Math.round(operatingWeight);
  return CABLE_KITS.find((kit) => tonnes >= kit.fromTonnes && tonnes <= kit.toTonnes) ?? null;
}
