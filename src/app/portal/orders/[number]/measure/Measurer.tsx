"use client";
// Click-to-measure on the customer's left-side photo. Staff click a
// reference (the printed mark's 4 corners, or 2 points with a known length),
// then the 3 arm pins. Points can be dragged afterwards; zoom helps to hit
// the pins. All points are in the photo's own pixels, whatever the zoom.
import { useEffect, useRef, useState, useTransition } from "react";
import {
  MARK_SKEW_LIMIT,
  lengths,
  markSkew,
  type MeasurePoints,
  type Point,
  type RealLengths,
  type Reference,
} from "@/lib/measure";
import { saveMeasurement } from "../../../actions";

type Mode = "mark" | "line";

// Corners in order around the square, starting anywhere: the mark may be
// turned to follow the boom, so "top-left" would mean nothing.
const MARK_STEPS = [
  "Mark: any outer corner",
  "Mark: next corner, going round",
  "Mark: next corner",
  "Mark: last corner",
];
const LINE_STEPS = ["Reference: one end", "Reference: other end"];
const ARM_STEPS = [
  "Boom foot pin (where the boom meets the machine)",
  "Boom–stick pin (where boom and stick meet)",
  "Stick end pin (bucket or tiltrotator)",
];

const ZOOMS = [1, 1.5, 2, 3];
const HANDLE_RADIUS = 7; // screen pixels

function initialPoints(saved: MeasurePoints | null): Point[] {
  if (!saved) return [];
  const reference = saved.reference.kind === "mark" ? saved.reference.corners : [saved.reference.a, saved.reference.b];
  return [...reference, saved.boomFoot, saved.boomStick, saved.stickEnd];
}

export function Measurer({
  number,
  photoUrl,
  saved,
  real,
}: {
  number: string;
  photoUrl: string;
  saved: MeasurePoints | null;
  /** Only on a test order whose real lengths are known; never entered here. */
  real: RealLengths | null;
}) {
  const [mode, setMode] = useState<Mode>(saved?.reference.kind ?? "mark");
  const [points, setPoints] = useState<Point[]>(() => initialPoints(saved));
  const [lineMeters, setLineMeters] = useState(saved?.reference.kind === "line" ? String(saved.reference.meters) : "");
  const [zoom, setZoom] = useState(1);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [unit, setUnit] = useState(1); // photo pixels per screen pixel
  const [drag, setDrag] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Real lengths start hidden, so the photo measurement can be shown first.
  const [showReal, setShowReal] = useState(false);
  const [saving, startSaving] = useTransition();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const refCount = mode === "mark" ? 4 : 2;
  const steps = [...(mode === "mark" ? MARK_STEPS : LINE_STEPS), ...ARM_STEPS];
  const meters = Number(lineMeters.replace(",", "."));
  const metersOk = mode === "mark" || (meters >= 0.1 && meters <= 20);
  const measure = points.length === steps.length && metersOk ? toMeasure(points, mode, meters) : null;
  const result = measure ? lengths(measure) : null;
  const skew = measure ? markSkew(measure.reference) : 0;

  // Keep handles and lines the same size on screen at any zoom.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !size) return;
    const update = () => setUnit(size.width / Math.max(1, svg.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [size]);

  function toPhoto(event: React.PointerEvent): Point | null {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix || !size) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return {
      x: Math.round(Math.min(size.width, Math.max(0, point.x))),
      y: Math.round(Math.min(size.height, Math.max(0, point.y))),
    };
  }

  function place(event: React.PointerEvent) {
    if (drag !== null || points.length >= steps.length) return;
    const point = toPhoto(event);
    if (point) setPoints([...points, point]);
  }

  function move(event: React.PointerEvent) {
    if (drag === null) return;
    const point = toPhoto(event);
    if (point) setPoints(points.map((old, i) => (i === drag ? point : old)));
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    // The points are clicked in order, so a new reference means starting again.
    setMode(next);
    setPoints([]);
    setError(null);
  }

  function save() {
    if (!measure) return;
    setError(null);
    startSaving(async () => {
      try {
        await saveMeasurement(number, measure);
      } catch (cause) {
        // redirect() after saving also lands here as a special error; let Next handle it.
        if (cause && typeof cause === "object" && "digest" in cause) throw cause;
        setError("Could not save. Try again.");
      }
    });
  }

  const ref = points.slice(0, refCount);
  const [boomFoot, boomStick, stickEnd] = points.slice(refCount);
  const r = HANDLE_RADIUS * unit;
  const stroke = 2 * unit;

  return (
    <div className="measure">
      <div className="measure-stage">
        <div className="measure-canvas" style={{ width: `${zoom * 100}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo streamed by our route */}
          <img
            src={photoUrl}
            alt="Customer's photo of the left side of the machine"
            draggable={false}
            // A cached photo can finish loading before the page is interactive, and then
            // onLoad never fires: read the size when the element is attached too.
            ref={(img) => {
              if (img?.complete && img.naturalWidth && !size) {
                setSize({ width: img.naturalWidth, height: img.naturalHeight });
              }
            }}
            onLoad={(event) =>
              setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
            }
          />
          {size ? (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${size.width} ${size.height}`}
              className={points.length < steps.length ? "is-placing" : undefined}
              onPointerDown={place}
              onPointerMove={move}
              onPointerUp={() => setDrag(null)}
              onPointerLeave={() => setDrag(null)}>
              {mode === "mark" && ref.length > 1 ? (
                <polyline
                  className="m-ref"
                  points={[...ref, ...(ref.length === 4 ? [ref[0]!] : [])].map((p) => `${p.x},${p.y}`).join(" ")}
                  strokeWidth={stroke}
                />
              ) : null}
              {mode === "line" && ref.length === 2 ? (
                <line className="m-ref" x1={ref[0]!.x} y1={ref[0]!.y} x2={ref[1]!.x} y2={ref[1]!.y} strokeWidth={stroke} />
              ) : null}
              {boomFoot && boomStick ? (
                <line className="m-arm" x1={boomFoot.x} y1={boomFoot.y} x2={boomStick.x} y2={boomStick.y} strokeWidth={stroke * 1.5} />
              ) : null}
              {boomStick && stickEnd ? (
                <line className="m-arm" x1={boomStick.x} y1={boomStick.y} x2={stickEnd.x} y2={stickEnd.y} strokeWidth={stroke * 1.5} />
              ) : null}
              {points.map((point, i) => (
                <g key={i}>
                  <circle
                    className={i < refCount ? "m-handle m-handle-ref" : "m-handle"}
                    cx={point.x}
                    cy={point.y}
                    r={r}
                    strokeWidth={stroke}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      svgRef.current?.setPointerCapture(event.pointerId);
                      setDrag(i);
                    }}
                  />
                  <text className="m-label" x={point.x + r * 1.4} y={point.y - r * 1.2} fontSize={13 * unit}>
                    {i + 1}
                  </text>
                </g>
              ))}
            </svg>
          ) : null}
        </div>
      </div>

      <aside className="portal-card measure-panel">
        <fieldset className="portal-choice">
          <legend>Scale from</legend>
          <label>
            <input type="radio" name="mode" checked={mode === "mark"} onChange={() => switchMode("mark")} /> Printed mark on the boom
          </label>
          <label>
            <input type="radio" name="mode" checked={mode === "line"} onChange={() => switchMode("line")} /> Two points, known length
          </label>
        </fieldset>
        {mode === "line" ? (
          <label className="measure-meters">
            Known length (m)
            <input
              type="text"
              inputMode="decimal"
              value={lineMeters}
              placeholder="e.g. 3,6 (track length)"
              onChange={(event) => setLineMeters(event.target.value)}
            />
          </label>
        ) : null}

        <ol className="measure-steps">
          {steps.map((step, i) => (
            <li key={step} className={i < points.length ? "is-done" : i === points.length ? "is-next" : undefined}>
              {step}
            </li>
          ))}
        </ol>
        <p className="portal-muted">
          {points.length < steps.length
            ? "Click on the photo to place the next point."
            : "All points placed. Drag any point to adjust."}
        </p>

        <div className="measure-buttons">
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setPoints(points.slice(0, -1))} disabled={points.length === 0}>
            Undo point
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setPoints([])} disabled={points.length === 0}>
            Start again
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)]!)} disabled={zoom === ZOOMS[0]}>
            Zoom −
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)]!)} disabled={zoom === ZOOMS[ZOOMS.length - 1]}>
            Zoom +
          </button>
        </div>

        {result ? (
          <dl className="portal-facts measure-result">
            <dt>Boom (pin to pin)</dt>
            <dd>{result.boom.toFixed(2)} m</dd>
            <dt>Stick (pin to pin)</dt>
            <dd>{result.stick.toFixed(2)} m</dd>
          </dl>
        ) : null}

        {real && result ? (
          <div className="measure-real">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setShowReal(!showReal)}>
              {showReal ? "Hide real lengths" : "Show real lengths"}
            </button>
            {showReal ? (
              <>
                <p className="portal-muted">Known for this test photo, to show how far off the photo measurement is.</p>
                <dl className="portal-facts measure-result">
                  {real.boom ? (
                    <>
                      <dt>Real boom</dt>
                      <dd>
                        {real.boom.toFixed(2)} m, off by {showOff(result.boom, real.boom)}
                      </dd>
                    </>
                  ) : null}
                  {real.stick ? (
                    <>
                      <dt>Real stick</dt>
                      <dd>
                        {real.stick.toFixed(2)} m, off by {showOff(result.stick, real.stick)}
                      </dd>
                    </>
                  ) : null}
                </dl>
              </>
            ) : null}
          </div>
        ) : null}

        {measure && skew > MARK_SKEW_LIMIT ? (
          <p className="portal-error">
            The mark is not square ({Math.round(skew * 100)}% off). Check that the corners were clicked in order around the square. If they were, the photo was taken at an angle and lengths can be wrong; ask for a new photo from straight to the side.
          </p>
        ) : null}
        {measure && mode === "line" ? (
          <p className="portal-muted">
            A reference on the tracks is closer to the camera than the boom, so lengths can come out about 10% short.
          </p>
        ) : null}
        {mode === "line" && lineMeters && !metersOk ? <p className="portal-error">Known length must be 0.1–20 m.</p> : null}
        {error ? <p className="portal-error">{error}</p> : null}

        <button type="button" className="btn btn-primary" onClick={save} disabled={!measure || saving}>
          {saving ? "Saving…" : "Save measurement"}
        </button>
      </aside>
    </div>
  );
}

/** "+3 cm (+0.6%)": the photo measurement minus the real length. */
function showOff(measured: number, real: number): string {
  const cm = Math.round((measured - real) * 100);
  const percent = ((measured - real) / real) * 100;
  const sign = (n: number) => (n > 0 ? "+" : "");
  return `${sign(cm)}${cm} cm (${sign(percent)}${percent.toFixed(1)}%)`;
}

function toMeasure(points: Point[], mode: Mode, meters: number): MeasurePoints {
  const reference: Reference =
    mode === "mark"
      ? { kind: "mark", corners: [points[0]!, points[1]!, points[2]!, points[3]!] }
      : { kind: "line", a: points[0]!, b: points[1]!, meters };
  const arm = points.slice(mode === "mark" ? 4 : 2);
  return { reference, boomFoot: arm[0]!, boomStick: arm[1]!, stickEnd: arm[2]! };
}
