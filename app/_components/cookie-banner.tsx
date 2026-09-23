"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CONSENT_STORAGE_KEY, type ConsentChoice } from "@/lib/consent";

// The stored choice is browser state, not React state, so it's read through
// useSyncExternalStore rather than an effect: the server snapshot reports
// "decided" so the banner never appears in the HTML (no flash for people who
// already answered, and nothing to mismatch at hydration), and the client
// reads localStorage for real once mounted.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Answering in one tab dismisses it in the others too.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readChoice(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    // Storage blocked: treat as undecided and ask.
    return null;
  }
}

function persist(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Nothing we can do; still dismiss so the banner isn't sticky.
  }
  for (const listener of [...listeners]) listener();
}

export function CookieBanner() {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "server");

  if (choice) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-50 md:inset-x-auto md:left-5 md:right-auto md:bottom-5 md:max-w-sm pointer-events-none"
    >
      <div className="pointer-events-auto rounded-lg border border-black/10 bg-white shadow-lg shadow-black/10 p-4 md:p-5">
        <p className="text-[14px] leading-relaxed text-(--brand-forest-deep)/80">
          We use a single cookie to remember this choice. Our analytics are cookieless: they count
          visits without storing anything on your device or identifying you.{" "}
          <Link href="/cookies" className="underline">
            Read more
          </Link>
          .
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => persist("essentials")}
            className="rounded-md border border-black/15 bg-white px-3.5 py-2 text-[13.5px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
          >
            Essentials only
          </button>
          <button
            type="button"
            onClick={() => persist("all")}
            className="rounded-md bg-(--brand-forest-deep) px-3.5 py-2 text-[13.5px] font-medium text-white hover:bg-black"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
