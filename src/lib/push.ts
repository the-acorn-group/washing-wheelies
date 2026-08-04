import { env } from "cloudflare:workers";
import { buildPushHTTPRequest, type PushSubscription } from "@pushforge/builder";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { pushSubscriptions } from "./db/schema";
import { site } from "./site";

// Web push to the owner's devices (the admin PWA). Same degradation rules as
// email and the CRM: without VAPID keys or a database this is a silent no-op,
// and a failed push must never break a customer's form submission.
//
// This used to be the `web-push` package, which needs Node's crypto and so
// can't run on Workers. @pushforge/builder does the same job on WebCrypto, but
// it wants the VAPID key as a JWK rather than the raw base64url pair. We
// convert the *existing* keypair below instead of generating a new one —
// rotating VAPID keys would invalidate every subscription already stored.

const publicKey = import.meta.env.PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = env.VAPID_PRIVATE_KEY;
const configured = Boolean(publicKey && privateKey);

export function pushConfigured(): boolean {
  return configured;
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/**
 * Build the P-256 JWK pushforge expects from the raw VAPID pair web-push used.
 * The public key is the uncompressed point 0x04 || X || Y; the private key is
 * the scalar `d` as-is.
 */
let cachedJwk: JsonWebKey | null | undefined;
function vapidJwk(): JsonWebKey | null {
  if (cachedJwk !== undefined) return cachedJwk;
  cachedJwk = null;
  if (!configured) return null;
  try {
    const pub = base64UrlToBytes(publicKey!);
    if (pub.length !== 65 || pub[0] !== 0x04) {
      console.error("[push] PUBLIC_VAPID_PUBLIC_KEY is not an uncompressed P-256 point");
      return null;
    }
    cachedJwk = {
      kty: "EC",
      crv: "P-256",
      x: bytesToBase64Url(pub.subarray(1, 33)),
      y: bytesToBase64Url(pub.subarray(33, 65)),
      d: privateKey!.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""),
      ext: true,
      key_ops: ["sign"],
    };
  } catch (err) {
    console.error("[push] could not derive VAPID JWK", err);
    cachedJwk = null;
  }
  return cachedJwk;
}

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export async function savePushSubscription(userId: string, sub: PushSubscriptionInput) {
  const db = await getDb();
  if (!db) return;
  // A device that re-subscribes keeps one row; ownership follows the session.
  await db
    .insert(pushSubscriptions)
    .values({ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userId })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { p256dh: sub.keys.p256dh, auth: sub.keys.auth, userId },
    });
}

export async function deletePushSubscription(endpoint: string) {
  const db = await getDb();
  if (!db || !endpoint) return;
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}

/**
 * Notify every subscribed admin device. Expired subscriptions (the push
 * service answers 404/410) are pruned as we go. Never throws.
 */
export async function sendAdminPush(input: { title: string; body: string; url: string }) {
  const jwk = vapidJwk();
  if (!jwk) return;
  try {
    const db = await getDb();
    if (!db) return;

    const subs = await db.select().from(pushSubscriptions);
    if (subs.length === 0) return;

    await Promise.all(
      subs.map(async (sub) => {
        const subscription: PushSubscription = {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        };
        try {
          const request = await buildPushHTTPRequest({
            privateJWK: jwk,
            subscription,
            message: {
              payload: input,
              adminContact: site.emailHref,
              options: { ttl: 24 * 60 * 60 },
            },
          });

          const res = await fetch(request.endpoint, {
            method: "POST",
            headers: request.headers,
            body: request.body,
          });

          if (res.status === 404 || res.status === 410) {
            await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
          } else if (!res.ok) {
            console.error("[push] send failed", res.status, await res.text());
          }
        } catch (err) {
          console.error("[push] send failed", err);
        }
      }),
    );
  } catch (err) {
    console.error("[push] failed", err);
  }
}
