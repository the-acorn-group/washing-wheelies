import type { CountyName } from "@/lib/site";

// Compact county badge for the coverage index: the same three motifs as
// CountyScene, reduced to a glyph on a tinted tile, so a row of county cards
// reads as one family without repeating the full landscape three times.
const TINTS: Record<CountyName, { from: string; to: string; glyph: string }> = {
  Berkshire: { from: "#dcebdf", to: "#b8d4c1", glyph: "#2c6446" },
  Hampshire: { from: "#e6eed9", to: "#c2d8b3", glyph: "#2f5a3c" },
  Surrey: { from: "#daece5", to: "#aed3c5", glyph: "#23533b" },
};

export function CountyMark({ county, className = "" }: { county: CountyName; className?: string }) {
  const t = TINTS[county];
  const gradientId = `ww-mark-${county.toLowerCase()}`;

  return (
    <svg viewBox="0 0 48 48" className={`size-12 shrink-0 ${className}`} role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={t.from} />
          <stop offset="100%" stopColor={t.to} />
        </linearGradient>
      </defs>

      <rect width="48" height="48" rx="14" fill={`url(#${gradientId})`} />

      {county === "Berkshire" && (
        <g fill={t.glyph}>
          <path d="M18 12 L24 22 L12 22 Z M18 18 L26 30 L10 30 Z M18 25 L28 37 L8 37 Z" />
          <path d="M33 18 L38 26 L28 26 Z M33 24 L40 34 L26 34 Z" opacity="0.6" />
        </g>
      )}

      {county === "Hampshire" && (
        <g fill={t.glyph}>
          <path d="M24 9 L30 20 L18 20 Z" />
          <rect x="19" y="20" width="10" height="18" />
          <rect x="30" y="26" width="9" height="12" opacity="0.6" />
          <rect x="9" y="28" width="9" height="10" opacity="0.45" />
        </g>
      )}

      {county === "Surrey" && (
        <g fill="none" stroke={t.glyph} strokeWidth="3" strokeLinecap="round">
          <path d="M9 20c4-3 8 3 12 0s8 3 12 0 5 1 6 1" />
          <path d="M9 28c4-3 8 3 12 0s8 3 12 0 5 1 6 1" opacity="0.7" />
          <path d="M9 36c4-3 8 3 12 0s8 3 12 0 5 1 6 1" opacity="0.4" />
        </g>
      )}
    </svg>
  );
}
