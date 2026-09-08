"use client";

import { CONSENT_STORAGE_KEY } from "@/lib/consent";

export function ResetConsent() {
  return (
    <button
      type="button"
      onClick={() => {
        try {
          window.localStorage.removeItem(CONSENT_STORAGE_KEY);
        } catch {
          // Storage blocked, the banner will show anyway.
        }
        window.location.reload();
      }}
      className="rounded-md border border-(--brand-forest-deep)/30 bg-white px-4 py-2 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
    >
      Reset cookie preferences
    </button>
  );
}
