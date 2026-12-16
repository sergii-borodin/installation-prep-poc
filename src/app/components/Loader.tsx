/**
 * Loading animation: an excavator drives left to right and levels the
 * ground with its bucket. Heaps ahead of the bucket disappear and a
 * straight line is left behind. Pure SVG and CSS (see .loader in
 * globals.css), so it works in server components and Suspense fallbacks.
 * `delayed` fades it in after a moment, so a quick wait shows no flash.
 */
export function Loader({ label, delayed = false }: { label: string; delayed?: boolean }) {
  return (
    <div className={delayed ? "loader loader-delayed" : "loader"} role="status" aria-label={label}>
      <svg viewBox="0 0 240 64" aria-hidden="true">
        <defs>
          {/* Both clips move with the excavator: one shows ground ahead
              of the bucket, the other shows the levelled line behind it. */}
          <clipPath id="loader-ahead">
            <rect className="loader-move" x="46" y="0" width="400" height="64" />
          </clipPath>
          <clipPath id="loader-behind">
            <rect className="loader-move" x="-354" y="0" width="400" height="64" />
          </clipPath>
        </defs>

        <path
          className="loader-heaps"
          clipPath="url(#loader-ahead)"
          d="M0 56 H20 Q32 40 44 56 H70 Q86 34 102 56 H128 Q138 46 148 56 H170 Q186 38 202 56 H240"
        />
        <line
          className="loader-flat"
          clipPath="url(#loader-behind)"
          x1="0"
          y1="56"
          x2="240"
          y2="56"
        />

        <g className="loader-move">
          <g className="loader-bob">
            {/* tracks */}
            <rect className="loader-track" x="0" y="46" width="30" height="9" rx="4.5" />
            <circle className="loader-wheel" cx="5" cy="50.5" r="2" />
            <circle className="loader-wheel" cx="15" cy="50.5" r="2" />
            <circle className="loader-wheel" cx="25" cy="50.5" r="2" />
            {/* body and cab */}
            <rect className="loader-body" x="2" y="36" width="26" height="9" rx="2" />
            <path className="loader-body" d="M6 36 V24 H18 L22 30 V36 Z" />
            <path className="loader-glass" d="M9 34 V27 H16.5 L19.5 31.5 V34 Z" />
            {/* arm and bucket, angled down so the bucket edge scrapes the ground */}
            <path className="loader-arm" d="M22 38 L34 28 L44 44" />
            <path className="loader-bucket" d="M40 44 L48 44 L46 55 L38 51 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}
