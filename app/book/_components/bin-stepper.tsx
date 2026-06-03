"use client";

import { useState } from "react";

type Props = {
  name: string;
  label: string;
  hint: string;
  swatch: string;
  defaultValue?: number;
  max?: number;
};

export function BinStepper({
  name,
  label,
  hint,
  swatch,
  defaultValue = 0,
  max = 4,
}: Props) {
  const [count, setCount] = useState(defaultValue);

  const dec = () => setCount((c) => Math.max(0, c - 1));
  const inc = () => setCount((c) => Math.min(max, c + 1));

  const active = count > 0;

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-md border p-4 transition-colors ${
        active
          ? "border-[var(--brand-forest-deep)]/40 bg-[var(--brand-cream-soft)]"
          : "border-black/10 bg-white"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          aria-hidden
          className="size-9 rounded-md shrink-0 border border-black/10"
          style={{ background: swatch }}
        />
        <div className="min-w-0">
          <p className="font-medium text-[15.5px] text-[var(--brand-forest-deep)] truncate">
            {label}
          </p>
          <p className="text-[13px] text-[var(--brand-forest-deep)]/60 truncate">{hint}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={dec}
          disabled={count === 0}
          aria-label={`Remove one ${label}`}
          className="size-9 rounded-full border border-black/15 text-[var(--brand-forest-deep)] flex items-center justify-center hover:border-[var(--brand-forest-deep)] disabled:opacity-30 disabled:hover:border-black/15"
        >
          −
        </button>
        <span
          aria-live="polite"
          className="w-6 text-center font-medium tabular-nums text-[var(--brand-forest-deep)]"
        >
          {count}
        </span>
        <button
          type="button"
          onClick={inc}
          disabled={count === max}
          aria-label={`Add one ${label}`}
          className="size-9 rounded-full border border-black/15 text-[var(--brand-forest-deep)] flex items-center justify-center hover:border-[var(--brand-forest-deep)] disabled:opacity-30 disabled:hover:border-black/15"
        >
          +
        </button>
      </div>

      <input type="hidden" name={name} value={count} />
    </div>
  );
}
