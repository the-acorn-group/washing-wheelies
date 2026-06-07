import "server-only";
import { headers } from "next/headers";
import { storeFunnelEvent } from "@/lib/lead-store";

export async function requestFingerprint() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    sourceIp: forwarded || h.get("x-real-ip") || "unknown",
    userAgent: h.get("user-agent") || "unknown",
  };
}

export async function trackServerEvent(event: string, metadata?: Record<string, unknown>) {
  const { sourceIp, userAgent } = await requestFingerprint();
  await storeFunnelEvent({ event, metadata, sourceIp, userAgent, ref: metadata?.ref as string | undefined });
}
