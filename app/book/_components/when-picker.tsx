"use client";

import { useState } from "react";
import { WEEKDAYS } from "@/lib/crm-types";

// Asks when the clean should happen. On the regular round we always visit on
// the customer's bin collection day, so monthly bookings just get the weekday
// question; one-offs can instead pick a specific date, and the chosen mode
// decides which input is rendered so the submitted form only ever carries one
// of the two. councilUrl/councilName point at the council's official bin-day
// finder for the postcode being booked, when we know it.
export function WhenPicker({
  plan,
  councilUrl,
  councilName,
}: {
  plan: "monthly" | "one-off";
  councilUrl?: string | null;
  councilName?: string;
}) {
  const [mode, setMode] = useState<"bin-day" | "date">("bin-day");
  const [minDate] = useState(() =>
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );

  const binDaySelect = (
    <>
      <label htmlFor="binDay" className="sr-only">
        Which day are your bins emptied?
      </label>
      <select
        id="binDay"
        name="binDay"
        required
        defaultValue=""
        className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
      >
        <option value="" disabled>
          Which day are your bins emptied?
        </option>
        {WEEKDAYS.map((day) => (
          <option key={day} value={day}>
            {day}
          </option>
        ))}
      </select>
      <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
        {councilUrl ? (
          <>
            Not sure?{" "}
            <a
              href={councilUrl}
              target="_blank"
              rel="noopener"
              className="underline text-(--brand-forest-deep)/80 hover:text-(--brand-forest-deep)"
            >
              Look yours up on {councilName || "your council"}
              &rsquo;s website
            </a>{" "}
            (opens in a new tab). We double-check it against the
            council&rsquo;s routes anyway.
          </>
        ) : (
          <>
            Not sure? Pick your best guess. We double-check it against the
            council&rsquo;s routes anyway.
          </>
        )}
      </p>
    </>
  );

  if (plan === "monthly") {
    return (
      <div>
        <span className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2">
          Your bin collection day
        </span>
        <div className="rounded-md border border-black/20 bg-white px-4 py-3.5">
          <p className="text-[13px] text-(--brand-forest-deep)/60 mb-2.5">
            The round visits every 4 weeks, right after the council empties
            your bins.
          </p>
          {binDaySelect}
        </div>
      </div>
    );
  }

  return (
    <fieldset>
      <legend className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2">
        When should we come?
      </legend>
      <div className="rounded-md border border-black/20 bg-white divide-y divide-black/10 overflow-hidden">
        <label className="flex items-start gap-3 px-4 py-3.5 cursor-pointer">
          <input
            type="radio"
            name="when"
            value="bin-day"
            checked={mode === "bin-day"}
            onChange={() => setMode("bin-day")}
            className="mt-0.5 size-4 shrink-0 accent-(--brand-forest-deep)"
          />
          <span className="min-w-0">
            <span className="block font-medium text-[15px] text-(--brand-forest-deep)">
              On my bin collection day
            </span>
            <span className="block text-[13px] text-(--brand-forest-deep)/60">
              We clean right after the council empties your bins.
            </span>
          </span>
        </label>

        {mode === "bin-day" && (
          <div className="px-4 py-3.5 bg-(--brand-cream-soft)">{binDaySelect}</div>
        )}

        <label className="flex items-start gap-3 px-4 py-3.5 cursor-pointer">
          <input
            type="radio"
            name="when"
            value="date"
            checked={mode === "date"}
            onChange={() => setMode("date")}
            className="mt-0.5 size-4 shrink-0 accent-(--brand-forest-deep)"
          />
          <span className="min-w-0">
            <span className="block font-medium text-[15px] text-(--brand-forest-deep)">
              A date that suits me
            </span>
            <span className="block text-[13px] text-(--brand-forest-deep)/60">
              Handy if your bins have just been emptied.
            </span>
          </span>
        </label>

        {mode === "date" && (
          <div className="px-4 py-3.5 bg-(--brand-cream-soft)">
            <label htmlFor="cleanDate" className="sr-only">
              Pick a date
            </label>
            <input
              id="cleanDate"
              name="cleanDate"
              type="date"
              required
              min={minDate}
              className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
            />
            <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
              Bins need to be empty on the day. We&rsquo;ll confirm the slot by
              email.
            </p>
          </div>
        )}
      </div>
    </fieldset>
  );
}
