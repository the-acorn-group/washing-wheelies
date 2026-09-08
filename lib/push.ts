import "server-only";

import webpush from "web-push";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { pushSubscriptions } from "./db/schema";
import { site } from "./site";

// Web push to the owner's devices (the admin PWA). Same degradation rules as
// email and the CRM: without VAPID keys or a database this is a silent no-op,
// and a failed push must never break a customer's form submission.

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const configured = Boolean(publicKey && privateKey);

if (configured) {
  webpush.setVapidDetails(site.emailHref, publicKey!, privateKey!);
}

export function pushConfigured(): boolean {
  return configured;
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
  if (!configured) return;
  try {
    const db = await getDb();
    if (!db) return;

    const subs = await db.select().from(pushSubscriptions);
    if (subs.length === 0) return;

    const payload = JSON.stringify(input);
    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload,
          );
        } catch (err) {
          const status = err instanceof webpush.WebPushError ? err.statusCode : 0;
          if (status === 404 || status === 410) {
            await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
          } else {
            console.error("[push] send failed", status, err);
          }
        }
      }),
    );
  } catch (err) {
    console.error("[push] failed", err);
  }
}
