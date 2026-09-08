import type { CountyName } from "@/lib/site";

// Flat-vector landscape for the area pages. We have no town photography for
// every page and the same stock photo 24 times would look worse than none, so
// each county gets its own scene instead: shared sky/hill/bin structure,
// county-specific palette and motif (Berkshire pines, Hampshire downs and
// spire, Surrey river). Decorative only, the copy carries the meaning.

type Palette = {
  skyTop: string;
  skyBottom: string;
  far: string;
  mid: string;
  near: string;
  motif: string;
  motifDeep: string;
  stone: string;
};

const PALETTES: Record<CountyName, Palette> = {
  Berkshire: {
    skyTop: "#eef5ea",
    skyBottom: "#d5e6d9",
    far: "#c1d7c6",
    mid: "#93bb9f",
    near: "#46815f",
    motif: "#3d7a55",
    motifDeep: "#2c6446",
    stone: "#eef1e6",
  },
  Hampshire: {
    skyTop: "#f5f6e9",
    skyBottom: "#e1ecd5",
    far: "#cbdcbb",
    mid: "#9ec190",
    near: "#517f52",
    motif: "#3f6f4c",
    motifDeep: "#2f5a3c",
    stone: "#f2f4e6",
  },
  Surrey: {
    skyTop: "#ecf4f2",
    skyBottom: "#d3e7df",
    far: "#b6d3c9",
    mid: "#83baa5",
    near: "#34714f",
    motif: "#2f6a4c",
    motifDeep: "#23533b",
    stone: "#e6ece2",
  },
};

/** Stacked-triangle conifer, drawn from its base point. */
const pine = (x: number, y: number, s = 1) =>
  [
    `M${x} ${y - 62 * s} L${x + 15 * s} ${y - 34 * s} L${x - 15 * s} ${y - 34 * s} Z`,
    `M${x} ${y - 46 * s} L${x + 21 * s} ${y - 12 * s} L${x - 21 * s} ${y - 12 * s} Z`,
    `M${x} ${y - 28 * s} L${x + 27 * s} ${y + 4 * s} L${x - 27 * s} ${y + 4 * s} Z`,
  ].join(" ");

/** Four-point sparkle, the "it's clean now" accent. */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;

const GROUND = 566;

const BINS = [
  { x: 200, s: 1, body: "#0e6e36", lid: "#0a5628" },
  { x: 396, s: 1.1, body: "#46748c", lid: "#375c70" },
  { x: 592, s: 0.95, body: "#8a6a3f", lid: "#6d5230" },
];

type Props = {
  county: CountyName;
  /** Aspect ratio of the frame (Tailwind class). The art is drawn 4:3. */
  aspectClass?: string;
  /**
   * Frame chrome. A prop rather than something callers override through
   * `className`, because two competing Tailwind utilities in one attribute are
   * settled by stylesheet order, not attribute order.
   */
  frameClass?: string;
  className?: string;
};

export function CountyScene({
  county,
  aspectClass = "aspect-[4/3]",
  frameClass = "rounded-2xl border border-black/10",
  className = "",
}: Props) {
  const p = PALETTES[county];
  const skyId = `ww-sky-${county.toLowerCase()}`;

  return (
    <div className={`overflow-hidden ${frameClass} ${aspectClass} ${className}`}>
      <svg
        viewBox="0 0 800 600"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="presentation"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="100%" stopColor={p.skyBottom} />
          </linearGradient>
        </defs>

        <rect width="800" height="600" fill={`url(#${skyId})`} />

        <circle cx="632" cy="120" r="78" fill="#f4e6b0" opacity="0.28" />
        <circle cx="632" cy="120" r="50" fill="#f4e6b0" opacity="0.9" />

        <g fill="#ffffff" opacity="0.7">
          <ellipse cx="170" cy="122" rx="58" ry="23" />
          <ellipse cx="206" cy="108" rx="40" ry="26" />
          <ellipse cx="132" cy="114" rx="33" ry="19" />
          <ellipse cx="430" cy="74" rx="42" ry="17" />
          <ellipse cx="456" cy="64" rx="28" ry="18" />
        </g>

        <path
          d="M0 330 C 110 292 210 318 300 300 C 390 282 470 262 560 288 C 650 314 730 318 800 300 L800 600 L0 600 Z"
          fill={p.far}
        />

        <path
          d="M0 402 C 120 366 240 402 360 386 C 480 370 600 344 720 380 C 750 389 780 392 800 388 L800 600 L0 600 Z"
          fill={p.mid}
        />

        {county === "Berkshire" && (
          <g fill={p.motif}>
            <path d={pine(92, 452, 1.25)} />
            <path d={pine(160, 442, 0.9)} />
            <path d={pine(28, 444, 1)} />
            <path d={pine(694, 448, 1.15)} fill={p.motifDeep} />
            <path d={pine(752, 438, 0.85)} />
            <path d={pine(636, 436, 0.7)} fill={p.motifDeep} />
          </g>
        )}

        {county === "Hampshire" && (
          <g>
            <rect x="512" y="404" width="46" height="46" fill={p.stone} />
            <rect x="546" y="366" width="30" height="84" fill={p.stone} />
            <path d="M561 322 L580 366 L542 366 Z" fill={p.motifDeep} />
            <path d="M561 306 V322" stroke={p.motifDeep} strokeWidth="4" strokeLinecap="round" />
            <path d="M553 313 H569" stroke={p.motifDeep} strokeWidth="4" strokeLinecap="round" />
            <rect x="556" y="386" width="10" height="18" rx="5" fill={p.motif} opacity="0.55" />
            <rect x="524" y="418" width="9" height="16" rx="4.5" fill={p.motif} opacity="0.45" />
            <g fill={p.motif}>
              <circle cx="120" cy="418" r="34" />
              <circle cx="88" cy="434" r="24" />
              <circle cx="152" cy="436" r="22" />
              <rect x="115" y="440" width="10" height="22" fill={p.motifDeep} />
            </g>
            <path
              d="M0 470 C 90 458 150 452 240 456"
              fill="none"
              stroke={p.motifDeep}
              strokeWidth="3"
              opacity="0.25"
            />
          </g>
        )}

        {county === "Surrey" && (
          <g>
            <path
              d="M392 300 C 380 344 344 384 306 432 C 288 456 274 470 268 486 L582 486 C 566 462 540 434 512 402 C 466 348 434 322 428 300 Z"
              fill="#b9d8dd"
              opacity="0.85"
            />
            <path
              d="M330 400 C 356 392 384 400 410 394"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.6"
            />
            <path
              d="M312 440 C 344 430 380 442 414 434"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.45"
            />
            <g fill={p.motif}>
              <circle cx="120" cy="412" r="38" />
              <circle cx="82" cy="432" r="26" />
              <circle cx="158" cy="434" r="24" />
              <rect x="114" y="438" width="11" height="26" fill={p.motifDeep} />
              <circle cx="678" cy="424" r="32" fill={p.motifDeep} />
              <circle cx="716" cy="440" r="22" fill={p.motifDeep} />
              <rect x="673" y="448" width="10" height="22" fill={p.motifDeep} />
            </g>
          </g>
        )}

        <path
          d="M0 468 C 160 440 320 470 480 456 C 620 444 720 442 800 458 L800 600 L0 600 Z"
          fill={p.near}
        />

        <g fill="#ffffff" opacity="0.75">
          <path d={sparkle(132, 508, 13)} />
          <path d={sparkle(688, 496, 16)} />
          <path d={sparkle(724, 534, 9)} />
          <path d={sparkle(96, 546, 8)} />
        </g>

        {BINS.map((bin) => (
          <g key={bin.x} transform={`translate(${bin.x} ${GROUND}) scale(${bin.s})`}>
            <ellipse cx="0" cy="8" rx="38" ry="7" fill="#000000" opacity="0.12" />
            <rect x="-30" y="-84" width="60" height="80" rx="8" fill={bin.body} />
            <path
              d="M-14 -74 V-16 M14 -74 V-16"
              stroke="#000000"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.1"
            />
            <rect x="-35" y="-100" width="70" height="18" rx="9" fill={bin.lid} />
            <rect x="-9" y="-107" width="18" height="9" rx="4.5" fill={bin.lid} />
            <circle cx="-18" cy="-2" r="8" fill="#26382f" />
            <circle cx="18" cy="-2" r="8" fill="#26382f" />
          </g>
        ))}
      </svg>
    </div>
  );
}
