"use client";

import { useEffect } from "react";

type FunnelTrackerProps = {
  event: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
};

export function FunnelTracker({ event, metadata }: FunnelTrackerProps) {
  useEffect(() => {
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
