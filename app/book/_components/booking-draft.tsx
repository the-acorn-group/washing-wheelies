"use client";

import { useEffect } from "react";
import { DRAFT_COOKIE, DRAFT_MAX_AGE_S, serializeDraft } from "@/lib/booking-draft";

// Booking resume, client half: these write the draft cookie that the /book
// server render reads to lead with the resume card. Scoped to /book so it
// never rides along on marketing-page requests. It's a strictly-necessary
// functional cookie (remembers the booking the visitor is actively making,
// like a shopping cart), so it needs no consent — but see the cookie policy.

// Rendered on steps 2–4. `signal` changes with the URL (pass the step's params)
// so the stored href tracks their latest position, even across soft navigations.
export function SaveProgress({ label, signal }: { label: string; signal: string }) {
  useEffect(() => {
    const { pathname, search } = window.location;
    const postcode = new URLSearchParams(search).get("postcode") ?? "";
    const value = serializeDraft({ href: pathname + search, label, postcode, at: Date.now() });
    document.cookie = `${DRAFT_COOKIE}=${value}; path=/book; max-age=${DRAFT_MAX_AGE_S}; samesite=lax`;
  }, [label, signal]);
  return null;
}

export function ClearProgress() {
  useEffect(() => {
    document.cookie = `${DRAFT_COOKIE}=; path=/book; max-age=0; samesite=lax`;
  }, []);
  return null;
}
