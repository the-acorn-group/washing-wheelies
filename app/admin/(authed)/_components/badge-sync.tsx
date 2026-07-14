"use client";

import { useEffect } from "react";

// The service worker sets the home-screen icon badge when push notifications
// arrive (see public/sw.js). Opening or returning to the app means they've
// been seen, so clear the badge and dismiss the delivered notifications.
export function BadgeSync() {
  useEffect(() => {
    const clear = async () => {
      try {
        await navigator.clearAppBadge?.();
        const reg = await navigator.serviceWorker?.getRegistration();
        for (const n of (await reg?.getNotifications()) ?? []) n.close();
      } catch {
        // Badging/notifications unsupported — nothing to clear.
      }
    };
    clear();
    const onVisible = () => {
      if (document.visibilityState === "visible") clear();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return null;
}
