import "server-only";

import { resendClient } from "./email";
import {
  htmlToText,
  recordInboundMessage,
  stripQuotedReply,
  threadByEmail,
  threadByToken,
  tokenFromRecipients,
} from "./messages";

// Inbound email, the customer's half of the conversation. Resend receives mail
// for the inbound address (MX records on that domain point at them), then POSTs
// an `email.received` webhook to /api/inbound/email. The route is a thin
// wrapper; the work is here, mirroring how the cron jobs are split.
//
// The webhook payload is metadata only, no body, so the message itself is
// fetched back with emails.receiving.get(). Everything returns a status rather
// than throwing: Resend retries any non-2xx, so "we can't use this email" has
// to answer 200 or it comes back forever.

export type InboundResult = {
  status: number;
  /** Short machine-ish reason, logged and returned in the JSON body. */
  reason: string;
};

function addressOf(raw: string | null | undefined): string {
  if (!raw) return "";
  return (raw.match(/<([^>]+)>/)?.[1] ?? raw).trim().toLowerCase();
}

/**
 * Out-of-office and other machine replies. Recording them would be noise, and
 * alerting on them would ping the owner's phone at 2am for nothing.
 */
function isAutoReply(headers: Record<string, string> | null): boolean {
  if (!headers) return false;
  const lookup: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) lookup[key.toLowerCase()] = value;

  const autoSubmitted = lookup["auto-submitted"];
  if (autoSubmitted && autoSubmitted.toLowerCase() !== "no") return true;
  if (lookup["x-autoreply"] || lookup["x-autorespond"]) return true;
  if (["bulk", "auto_reply", "junk"].includes((lookup.precedence ?? "").toLowerCase())) {
    return true;
  }
  return false;
}

export async function handleInboundEmail(
  payload: string,
  headers: Headers,
): Promise<InboundResult> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const resend = resendClient();
  // Unsigned payloads are never processed: this endpoint writes to a customer's
  // thread and pushes to the owner's phone, so it has to be Resend calling.
  if (!secret || !resend) {
    console.warn("[inbound] RESEND_WEBHOOK_SECRET or RESEND_API_KEY not set, ignoring webhook");
    return { status: 503, reason: "not-configured" };
  }

  // Standard Webhooks signature headers. Resend has sent these under both the
  // svix-* and the spec's webhook-* names, so read whichever turned up.
  const header = (name: string) =>
    headers.get(`webhook-${name}`) ?? headers.get(`svix-${name}`) ?? "";
  const id = header("id");
  const timestamp = header("timestamp");
  const signature = header("signature");
  if (!id || !timestamp || !signature) return { status: 401, reason: "unsigned" };

  let event;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: { id, timestamp, signature },
      webhookSecret: secret,
    });
  } catch (err) {
    console.error("[inbound] signature verification failed", err);
    return { status: 401, reason: "bad-signature" };
  }

  if (event.type !== "email.received") return { status: 200, reason: "ignored-event" };
  const received = event.data;

  const { data: full, error } = await resend.emails.receiving.get(received.email_id);
  if (error || !full) {
    console.error("[inbound] couldn't fetch the received email", error);
    // A fetch failure is ours, not theirs: 500 so Resend retries it later.
    return { status: 500, reason: "fetch-failed" };
  }

  if (isAutoReply(full.headers)) return { status: 200, reason: "auto-reply" };

  const raw = full.text?.trim() || htmlToText(full.html ?? "");
  if (!raw) return { status: 200, reason: "empty" };

  // The plus-tag on whichever address it was sent to names the thread. Falling
  // back to the sender covers a client that mangled the address, or someone
  // writing to the inbound mailbox from scratch.
  const token = tokenFromRecipients([...(received.received_for ?? []), ...(received.to ?? [])]);
  const thread =
    (token ? await threadByToken(token) : null) ?? (await threadByEmail(addressOf(received.from)));
  if (!thread) {
    console.warn("[inbound] no thread for", addressOf(received.from));
    return { status: 200, reason: "no-thread" };
  }

  const body = stripQuotedReply(raw) || raw.trim();
  const result = await recordInboundMessage({
    thread,
    body,
    channel: "email",
    externalId: received.email_id,
  });
  if (!result.ok) {
    console.error("[inbound] couldn't record the reply", result.error);
    return { status: 500, reason: "record-failed" };
  }

  return { status: 200, reason: "recorded" };
}
