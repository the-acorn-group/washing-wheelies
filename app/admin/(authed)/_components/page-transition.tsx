"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ComponentProps, type MouseEvent } from "react";

// Native-style navigation stack for the admin PWA, typed by the link that
// navigated (see globals.css for the keyframes):
//   nav-forward  drilling into a detail page (slides left)
//   nav-back     returning up the hierarchy (slides right)
//   nav-tab      sibling tab switches (quick crossfade)
//
// This used React's <ViewTransition>, which only exists on React's
// experimental channel, so it drives the browser's View Transitions API
// directly instead: the kind is stamped on <html> for CSS to match, and the
// transition holds until the new pathname has actually rendered. Browsers
// without the API (and anyone who prefers reduced motion) just navigate.
export type NavKind = "nav-forward" | "nav-back" | "nav-tab";

/** Resolver for the transition currently waiting on a route change. */
let settle: (() => void) | null = null;

function finish() {
  const resolve = settle;
  settle = null;
  resolve?.();
}

function canAnimate(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * A <Link> that animates the navigation it triggers. Modified clicks and
 * new-tab clicks fall through to the browser untouched.
 */
export function TransitionLink({
  kind,
  href,
  onClick,
  ...rest
}: { kind: NavKind } & ComponentProps<typeof Link>) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!canAnimate()) return;

    event.preventDefault();
    const root = document.documentElement;
    root.dataset.navKind = kind;

    const transition = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
          // Never leave the document frozen if the navigation stalls: the
          // animation itself is 320ms, so a second is a generous ceiling.
          setTimeout(finish, 1000);
          router.push(String(href));
        }),
    );

    transition.finished.finally(() => {
      delete root.dataset.navKind;
    });
  }

  return <Link {...rest} href={href} onClick={handleClick} />;
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // The new route has rendered, so let the view transition swap the snapshots.
  useEffect(finish, [pathname]);

  return (
    // Opaque and at least viewport-tall so the push/pop snapshots cover the
    // page underneath instead of ghosting through (see globals.css).
    <div className="min-h-dvh bg-(--brand-cream-soft)">{children}</div>
  );
}
