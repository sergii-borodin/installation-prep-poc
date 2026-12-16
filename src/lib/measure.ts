// Measuring the boom and stick on the left-side photo.
// Shared by the portal's measuring page (browser) and the save action (server).
//
// Lengths are pin to pin. Pixel lengths turn into metres with a scale from a
// reference in the photo: the printed measuring mark taped on the boom (best,
// because it sits in the same plane as the arm), or two points with a known
// distance, for example the track length from the spec sheet. The tracks are
// closer to the camera than the boom, so a track reference makes the arm
// come out roughly 10% short.

export type Point = { x: number; y: number };

export type Reference =
  | { kind: "mark"; corners: [Point, Point, Point, Point] }
  | { kind: "line"; a: Point; b: Point; meters: number };

export type MeasurePoints = {
  reference: Reference;
  boomFoot: Point; // boom foot pin
  boomStick: Point; // boom–stick pin
  stickEnd: Point; // stick end pin (bucket or tiltrotator)
};

/** The black square on the printed mark: 180 mm along each outer edge. */
export const MARK_METERS = 0.18;

/** A mark whose sides differ more than this was photographed at an angle. */
export const MARK_SKEW_LIMIT = 0.15;

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function markSides(corners: [Point, Point, Point, Point]): number[] {
  return corners.map((corner, i) => distance(corner, corners[(i + 1) % 4]!));
}

/** Pixels per metre. */
export function pixelsPerMeter(reference: Reference): number {
  if (reference.kind === "line") return distance(reference.a, reference.b) / reference.meters;
  const sides = markSides(reference.corners);
  return sides.reduce((sum, side) => sum + side, 0) / sides.length / MARK_METERS;
}

/** How far the mark is from a square: 0 is straight on; above MARK_SKEW_LIMIT is at an angle. */
export function markSkew(reference: Reference): number {
  if (reference.kind !== "mark") return 0;
  const sides = markSides(reference.corners);
  return Math.max(...sides) / Math.min(...sides) - 1;
}

export function referenceMeters(reference: Reference): number {
  return reference.kind === "mark" ? MARK_METERS : reference.meters;
}

export function lengths(points: MeasurePoints): { boom: number; stick: number } {
  const scale = pixelsPerMeter(points.reference);
  return {
    boom: distance(points.boomFoot, points.boomStick) / scale,
    stick: distance(points.boomStick, points.stickEnd) / scale,
  };
}

const isPoint = (value: unknown): value is Point =>
  typeof value === "object" &&
  value !== null &&
  Number.isFinite((value as Point).x) &&
  Number.isFinite((value as Point).y) &&
  (value as Point).x >= 0 &&
  (value as Point).y >= 0 &&
  (value as Point).x <= 20_000 &&
  (value as Point).y <= 20_000;

/** Checks points sent from the browser before they are saved. */
export function readMeasurePoints(value: unknown): MeasurePoints | null {
  if (typeof value !== "object" || value === null) return null;
  const input = value as Record<string, unknown>;
  const ref = input.reference as Record<string, unknown> | undefined;
  if (!isPoint(input.boomFoot) || !isPoint(input.boomStick) || !isPoint(input.stickEnd) || !ref) return null;

  let reference: Reference;
  if (ref.kind === "mark" && Array.isArray(ref.corners) && ref.corners.length === 4 && ref.corners.every(isPoint)) {
    reference = { kind: "mark", corners: ref.corners as [Point, Point, Point, Point] };
  } else if (
    ref.kind === "line" &&
    isPoint(ref.a) &&
    isPoint(ref.b) &&
    typeof ref.meters === "number" &&
    ref.meters >= 0.1 &&
    ref.meters <= 20
  ) {
    reference = { kind: "line", a: ref.a, b: ref.b, meters: ref.meters };
  } else {
    return null;
  }

  const points = { reference, boomFoot: input.boomFoot, boomStick: input.boomStick, stickEnd: input.stickEnd };
  if (pixelsPerMeter(reference) < 1) return null; // reference too small to measure with
  return points;
}

/** Real lengths, known only for a test order (set in the database, never entered in the app). */
export type RealLengths = { boom: number | null; stick: number | null };
