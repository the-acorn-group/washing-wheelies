"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export const CONSENT_STORAGE_KEY = "ww-cookie-consent";

type Choice = "essentials" | "all";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!stored) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function persist(choice: Choice) {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {}
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-50 md:inset-x-auto md:left-5 md:right-auto md:bottom-5 md:max-w-sm pointer-events-none"
    >
      <div className="pointer-events-auto rounded-lg border border-black/10 bg-white shadow-lg shadow-black/10 p-4 md:p-5">
        <p className="text-[14px] leading-relaxed text-[var(--brand-forest-deep)]/80">
          We use a single cookie to remember this choice. We don&rsquo;t run analytics today — if we
          add them, we&rsquo;ll only turn them on with your consent.{" "}
          <Link href="/cookies" className="underline">
            Read more
          </Link>
          .
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => persist("essentials")}
            className="rounded-md border border-black/15 bg-white px-3.5 py-2 text-[13.5px] font-medium text-[var(--brand-forest-deep)] hover:border-[var(--brand-forest-deep)]"
          >
            Essentials only
          </button>
          <button
            type="button"
            onClick={() => persist("all")}
            className="rounded-md bg-[var(--brand-forest-deep)] px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-black"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
