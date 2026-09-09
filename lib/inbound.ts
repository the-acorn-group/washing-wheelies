import "server-only";

import { inboundClient } from "./email";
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

/**
 * Whether a failed fetch of the received email is worth another go. Anything
 * that might come good gets one — a transport blip, a rate limit, an API key
 * nobody has widened yet — and only an email that isn't there to fetch is
 * hopeless, because Resend will otherwise retry a doomed request for hours.
 */
function isRetryable(error: { statusCode: number | null } | null): boolean {
  const status = error?.statusCode ?? null;
  if (status === null) return true;
  return ![404, 410, 422].includes(status);
}

export async function handleInboundEmail(
  payload: string,
  headers: Headers,
): Promise<InboundResult> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  // Keyed by RESEND_INBOUND_API_KEY when that's set: fetching the body back is
  // a read, which a sending-only key can't do (see lib/email.tsx).
  const resend = inboundClient();
  // Unsigned payloads are never processed: this endpoint writes to a customer's
  // thread and pushes to the owner's phone, so it has to be Resend calling.
  if (!secret || !resend) {
    console.warn("[inbound] RESEND_WEBHOOK_SECRET or a Resend API key isn't set, ignoring webhook");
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
  // Empty unless the fetch failed, in which case it names the failure: it goes
  // back in the response body, which is what Resend shows against the delivery
  // attempt, so a failing webhook says why without a trip to the Vercel logs.
  let unfetched = "";
  if (error || !full) {
    unfetched = error ? `${error.name}/${error.statusCode ?? "no-response"}` : "empty-response";
    console.error("[inbound] couldn't fetch the received email", received.email_id, unfetched, error);
    // 401 restricted_api_key is the likely one: reading a received email needs
    // a full-access key, which is what RESEND_INBOUND_API_KEY is for. That is
    // fixable while the retries are still coming, so keep answering 500.
    if (isRetryable(error)) return { status: 500, reason: `fetch-failed ${unfetched}` };
  }

  if (isAutoReply(full?.headers ?? null)) return { status: 200, reason: "auto-reply" };

  const raw = full ? full.text?.trim() || htmlToText(full.html ?? "") : "";
  if (full && !raw) return { status: 200, reason: "empty" };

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

  // With no body to quote there is only the webhook's own metadata left. Record
  // that much rather than dropping the reply on the floor: the owner still gets
  // the alert, and can go and read the message in Resend.
  const body = full
    ? stripQuotedReply(raw) || raw.trim()
    : `[A reply arrived, but Resend wouldn't hand over its text (${unfetched}). Subject: ${received.subject || "(none)"}]`;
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

  return { status: 200, reason: unfetched ? `recorded-without-body ${unfetched}` : "recorded" };
}
