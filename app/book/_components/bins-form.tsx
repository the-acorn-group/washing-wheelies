"use client";

import Link from "next/link";
import { useState } from "react";
import type { BinCounts } from "@/lib/site";
import type { BookingPlan } from "@/lib/booking-state";
import { SubmitButton } from "@/app/_components/submit-button";
import { BookingSummary } from "./booking-summary";
import { saveBins } from "../actions";

const BIN_TYPES = [
  {
    name: "general",
    label: "General waste",
    hint: "Black or grey lid, weekly or fortnightly",
    swatch: "#1f2520",
  },
  {
    name: "recycling",
    label: "Recycling",
    hint: "Blue or green lid, mixed paper and plastic",
    swatch: "#2a5a8a",
  },
  {
    name: "garden",
    label: "Garden waste",
    hint: "Brown or green lid, seasonal collection",
    swatch: "#3f6b2f",
  },
  {
    name: "food",
    label: "Food waste",
    hint: "Small kerbside caddy, weekly",
    swatch: "#7a4a2a",
  },
] as const;

const MAX = 4;

// The bin steppers and the running total are one component so the price can
// follow the counts without a round-trip. The counts post as hidden inputs, and
// the server re-derives the price from them, so what's on screen and what we
// charge come from the same helpers either way.
export function BinsForm({
  draftToken,
  plan,
  postcode,
  initial,
}: {
  draftToken: string;
  plan: BookingPlan;
  postcode: string;
  initial: BinCounts;
}) {
  const [counts, setCounts] = useState<BinCounts>(initial);

  const step = (name: keyof BinCounts, delta: number) =>
    setCounts((prev) => ({
      ...prev,
      [name]: Math.min(MAX, Math.max(0, prev[name] + delta)),
    }));

  return (
    <form action={saveBins} className="mt-7 space-y-3">
      <input type="hidden" name="draftToken" value={draftToken} />

      {BIN_TYPES.map((b) => {
        const count = counts[b.name];
        const active = count > 0;
        return (
          <div
            key={b.name}
            className={`flex items-center justify-between gap-4 rounded-md border p-4 transition-colors ${
              active
                ? "border-(--brand-forest-deep)/40 bg-(--brand-cream-soft)"
                : "border-black/10 bg-white"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                aria-hidden
                className="size-9 rounded-md shrink-0 border border-black/10"
                style={{ background: b.swatch }}
              />
              <div className="min-w-0">
                <p className="font-medium text-[15.5px] text-(--brand-forest-deep) truncate">
                  {b.label}
                </p>
                <p className="text-[13px] text-(--brand-forest-deep)/60 truncate">{b.hint}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => step(b.name, -1)}
                disabled={count === 0}
                aria-label={`Remove one ${b.label}`}
                className="size-9 rounded-full border border-black/15 text-(--brand-forest-deep) flex items-center justify-center hover:border-(--brand-forest-deep) disabled:opacity-30 disabled:hover:border-black/15"
              >
                −
              </button>
              <span
                aria-live="polite"
                className="w-6 text-center font-medium tabular-nums text-(--brand-forest-deep)"
              >
                {count}
              </span>
              <button
                type="button"
                onClick={() => step(b.name, 1)}
                disabled={count === MAX}
                aria-label={`Add one ${b.label}`}
                className="size-9 rounded-full border border-black/15 text-(--brand-forest-deep) flex items-center justify-center hover:border-(--brand-forest-deep) disabled:opacity-30 disabled:hover:border-black/15"
              >
                +
              </button>
            </div>

            <input type="hidden" name={b.name} value={count} />
          </div>
        );
      })}

      <p className="pt-2 text-[13.5px] text-(--brand-forest-deep)/60">
        {plan === "one-off"
          ? "One-off cleans are £10 for one bin, £15 for two, £25 for three or £30 for four, all done at the same time, no commitment."
          : "The regular round is £5 a bin, every 4 weeks, minimum two bins, and we wash your food caddy free."}
      </p>

      <BookingSummary plan={plan} postcode={postcode} counts={counts} className="mt-6" />

      <p className="pt-2 text-[13.5px] text-(--brand-forest-deep)/60">
        Up to four bins per address. Got more, or a 1100L Eurobin?{" "}
        <Link href="/commercial" className="underline">
          Tell us about your site
        </Link>{" "}
        and we&rsquo;ll price it directly.
      </p>

      <div className="flex items-center justify-between gap-3 md:pt-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
        <Link
          href="/book"
          className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
        >
          ← Back
        </Link>
        <SubmitButton pendingLabel="Saving…">
          Continue <span aria-hidden>→</span>
        </SubmitButton>
      </div>
    </form>
  );
}
