"use client";

import { useEffect } from "react";
import { CONSENT_STORAGE_KEY } from "./cookie-banner";

type FunnelTrackerProps = {
  event: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
};

export function FunnelTracker({ event, metadata }: FunnelTrackerProps) {
  useEffect(() => {
    let consent = "essentials";
    try {
      consent = window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "essentials";
    } catch {}

    if (consent !== "all") return;

    const body = JSON.stringify({ event, metadata });

    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
      return;
    }

    void fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    });
  }, [event, metadata]);

  return null;
}
