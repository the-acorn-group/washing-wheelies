"use client";

import { track } from "@vercel/analytics";
import { useEffect } from "react";

// Phone and email links are plain <a>s scattered through server components,
// so one delegated listener counts them instead of turning each into a client
// component. Renders nothing.
export function ContactLinkTracking() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href") ?? "";
      const page = window.location.pathname;
      if (href.startsWith("tel:")) track("Phone Clicked", { page });
      else if (href.startsWith("mailto:")) track("Email Clicked", { page });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
