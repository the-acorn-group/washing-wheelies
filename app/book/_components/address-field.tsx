"use client";

import { useState } from "react";

type AddressOption = { id: string; label: string };

// The details-step address field. A plain text input is always the source of
// truth (name="address"); when lookup is available it's assisted by a
// "Find address" button that fetches addresses for the postcode and lets the
// visitor pick one to fill it in. Everything degrades to just the text input.
export function AddressField({
  postcode,
  defaultValue,
  lookupAvailable,
  hint,
}: {
  postcode: string;
  defaultValue?: string;
  lookupAvailable: boolean;
  hint?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [options, setOptions] = useState<AddressOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const find = () => {
    setLoading(true);
    setFailed(false);
    fetch(`/api/address?postcode=${encodeURIComponent(postcode)}`)
      .then((res) => res.json())
      .then((body: { addresses?: AddressOption[] }) => {
        setLoading(false);
        if (body.addresses?.length) setOptions(body.addresses);
        else setFailed(true);
      })
      .catch(() => {
        setLoading(false);
        setFailed(true);
      });
  };

  return (
    <div>
      <label
        htmlFor="address"
        className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
      >
        Address
      </label>

      {lookupAvailable && (
        <div className="mb-2 flex gap-2">
          <select
            aria-label="Find your address"
            value=""
            disabled={!options}
            onChange={(e) => {
              const chosen = options?.find((o) => o.id === e.target.value);
              if (chosen) setValue(chosen.label);
            }}
            className="min-w-0 flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[14px] outline-none focus:border-(--brand-forest-deep) bg-white disabled:opacity-60"
          >
            <option value="" disabled>
              {options ? "Select your address…" : `Find your address in ${postcode || "your postcode"}`}
            </option>
            {(options ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={find}
            disabled={loading}
            className="shrink-0 rounded-md border border-(--brand-forest-deep)/30 px-4 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60"
          >
            {loading ? "…" : "Find"}
          </button>
        </div>
      )}

      <input
        id="address"
        name="address"
        required
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="street-address"
        placeholder="e.g. 12 The Lane, Caversham, Reading"
        className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
      />

      {failed && (
        <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
          We couldn&rsquo;t find addresses for that postcode — please type yours in.
        </p>
      )}
      {hint && !failed && (
        <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">{hint}</p>
      )}
    </div>
  );
}
