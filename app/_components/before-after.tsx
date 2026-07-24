"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

// Drag-to-compare before/after slider. The "after" image sizes the box; the
// "before" image sits on top and is revealed left-to-right via clip-path, so
// nothing is measured or squished. A transparent range input over the whole
// thing drives it — giving pointer drag, click-to-jump and keyboard control
// for free, with an accessible label.
export function BeforeAfter({
  before,
  after,
  alt,
  aspectClass = "aspect-[3/4]",
  stretch = false,
}: {
  before: string;
  after: string;
  alt: string;
  /** Container aspect ratio (Tailwind class). */
  aspectClass?: string;
  /** Stretch the images to fill the box (object-fill) rather than cropping. */
  stretch?: boolean;
}) {
  const [pos, setPos] = useState(50);
  const fit = stretch ? "object-fill" : "object-cover";

  return (
    <div
      className={`relative ${aspectClass} w-full select-none overflow-hidden rounded-xl border border-black/10 bg-(--brand-cream-soft)`}
    >
      <img
        src={after}
        alt={`After — ${alt}`}
        draggable={false}
        className={`pointer-events-none absolute inset-0 h-full w-full ${fit}`}
      />
      <img
        src={before}
        alt={`Before — ${alt}`}
        draggable={false}
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        className={`pointer-events-none absolute inset-0 h-full w-full ${fit}`}
      />

      <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-white">
        Before
      </span>
      <span className="absolute right-3 top-3 rounded-full bg-(--brand-forest-deep) px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-white">
        After
      </span>

      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 shadow-[0_0_6px_rgba(0,0,0,0.35)]"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow ring-1 ring-black/10">
          <svg width="16" height="16" viewBox="0 0 16 16" className="text-(--brand-forest-deep)">
            <path
              d="M6 4 2.5 8 6 12M10 4l3.5 4L10 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Drag to compare before and after"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
