"use client";

import { ViewTransition } from "react";
import { usePathname } from "next/navigation";

// Keyed by pathname so route changes unmount the old page and mount the new
// one inside a <ViewTransition>, letting the browser animate between them.
// The animation is picked by the transitionTypes tagged on whichever <Link>
// triggered the navigation (see globals.css for the keyframes):
//   nav-forward — drilling into a detail page (slides left)
//   nav-back    — returning up the hierarchy (slides right)
//   nav-tab     — sibling tab switches (quick crossfade)
// Untyped navigations (browser back/forward, search-param changes) swap
// instantly, and browsers without the View Transitions API just don't animate.
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const types = {
    "nav-forward": "nav-forward",
    "nav-back": "nav-back",
    "nav-tab": "nav-tab",
    default: "none",
  } as const;

  return (
    <ViewTransition key={pathname} enter={types} exit={types} default="none">
      {/* Opaque and at least viewport-tall so the push/pop snapshots cover
          the page underneath instead of ghosting through (see globals.css). */}
      <div className="min-h-dvh bg-(--brand-cream-soft)">{children}</div>
    </ViewTransition>
  );
}
