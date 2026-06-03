"use client";

import { CONSENT_STORAGE_KEY } from "@/app/_components/cookie-banner";

export function ResetConsent() {
  return (
    <button
      type="button"
      onClick={() => {
        try {
          window.localStorage.removeItem(CONSENT_STORAGE_KEY);
        } catch {}
        window.location.reload();
      }}
      className="rounded-md border border-[var(--brand-forest-deep)]/30 bg-white px-4 py-2 text-[14px] font-medium text-[var(--brand-forest-deep)] hover:border-[var(--brand-forest-deep)]"
    >
      Reset cookie preferences
    </button>
  );
}
