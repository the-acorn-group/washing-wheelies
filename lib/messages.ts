import "server-only";

import { and, count, desc, eq, inArray, isNull, max, sql } from "drizzle-orm";
import { getDb, dbConfigured, type Db } from "./db";
import { customers, messages } from "./db/schema";
import { sendCustomerMessage, sendInboundAlert } from "./email";
import { sendAdminPush } from "./push";
import { site } from "./site";

// Two-way messaging between the admin and a customer, one thread per customer.
//
// Outbound: the admin writes in /admin, we store the message and email it with
// a per-thread Reply-To (reply+<token>@…) and a link to the hosted reply page.
// Inbound: the customer either replies in their mail client, which Resend's
// inbound webhook posts to /api/inbound/email, or types into /reply/<token>.
// Both land as the same row, so the thread reads the same whichever they used.
//
// The token is the whole of the customer's authorisation, so it addresses one
// thread and nothing else: it can read and append to that conversation, and
// there is no other data behind it.

export {
  MESSAGE_MAX_LENGTH,
  REPLY_MARKER,
  type Conversation,
  type Message,
  type MessageChannel,
  type MessageDirection,
} from "./messages-types";
import {
  MESSAGE_MAX_LENGTH,
  type Conversation,
  type Message,
  type MessageChannel,
} from "./messages-types";

/** reply@… address that Resend routes inbound mail from, if one is set up. */
const inboundAddress = (process.env.RESEND_INBOUND_ADDRESS ?? "").trim().toLowerCase();

export function messagingConfigured(): boolean {
  return dbConfigured();
}

/** Whether replies can come back by email, or only through the reply page. */
export function inboundEmailConfigured(): boolean {
  return Boolean(inboundAddress.includes("@"));
}

function mintToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Per-thread Reply-To: the plus-tag is what identifies the conversation. */
export function replyToAddress(token: string): string | null {
  if (!inboundEmailConfigured() || !token) return null;
  const [local, domain] = inboundAddress.split("@");
  return local && domain ? `${local}+${token}@${domain}` : null;
}

export function replyPageUrl(token: string): string {
  return `${site.url}/reply/${token}`;
}

/**
 * Pull the thread token out of the addresses an inbound email was sent to.
 * Any recipient may carry it, and the address arrives in every shape a mail
 * client can produce ("Name <a+b@c>", uppercase, angle brackets), so this
 * normalises first. An unknown token simply finds no thread later, which is
 * why matching here can afford to be permissive.
 */
export function tokenFromRecipients(addresses: (string | null | undefined)[]): string | null {
  for (const raw of addresses) {
    if (!raw) continue;
    const address = (raw.match(/<([^>]+)>/)?.[1] ?? raw).trim().toLowerCase();
    const tag = address.match(/^[^+@\s]+\+([^@\s]+)@/)?.[1];
    if (tag) return tag;
  }
  return null;
}

const QUOTE_PATTERNS = [
  /^\s*-{2,}\s*please reply above this line\s*-{2,}\s*$/i,
  /^\s*on .*wrote:\s*$/i,
  /^\s*-{3,}\s*original message\s*-{3,}\s*$/i,
  /^\s*_{5,}\s*$/,
  /^\s*from:\s.+$/i,
  /^\s*>{1,}/,
  /^\s*sent from my /i,
  /^--\s*$/,
];

/**
 * Keep only what the customer actually typed. Their client appends the whole
 * thread underneath a header we can recognise ("On … wrote:", "> " quoting,
 * our own marker line), so cut at the first one of those and trim the blank
 * lines it leaves behind. If nothing matches we keep the text as-is: showing
 * a little too much beats swallowing the reply.
 */
export function stripQuotedReply(text: string): string {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const cut = lines.findIndex((line) => QUOTE_PATTERNS.some((re) => re.test(line)));
  const kept = cut === -1 ? lines : lines.slice(0, cut);
  return kept.join("\n").trim();
}

/** Last resort when an inbound email is HTML-only: flatten it to text. */
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function clampBody(body: string): string {
  return body.trim().slice(0, MESSAGE_MAX_LENGTH);
}

// --- Thread identity --------------------------------------------------------

export type Thread = {
  customerId: number;
  token: string;
  name: string;
  email: string;
  ref: string;
};

function threadName(row: { name: string; businessName: string; email: string; id: number }) {
  return row.businessName || row.name || row.email || `Customer #${row.id}`;
}

/** The customer's token, minting one the first time we message them. */
async function ensureToken(db: Db, customerId: number): Promise<string | null> {
  const rows = await db
    .select({ token: customers.threadToken })
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);
  if (!rows.length) return null;
  if (rows[0].token) return rows[0].token;

  const token = mintToken();
  await db.update(customers).set({ threadToken: token }).where(eq(customers.id, customerId));
  return token;
}

/** Resolve the thread a reply belongs to, from its token. */
export async function threadByToken(token: string): Promise<Thread | null> {
  const db = await getDb();
  if (!db || !token) return null;
  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.threadToken, token))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    customerId: row.id,
    token,
    name: threadName(row),
    email: row.email,
    ref: row.ref,
  };
}

/**
 * Fall back to the sender's address when a reply arrives without a usable
 * token (a mail client that dropped the plus-tag, or someone writing to the
 * inbound address from scratch). Only ever matches an existing customer.
 */
export async function threadByEmail(email: string): Promise<Thread | null> {
  const db = await getDb();
  if (!db || !email) return null;
  const rows = await db
    .select()
    .from(customers)
    .where(sql`lower(${customers.email}) = ${email.toLowerCase()}`)
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const token = row.threadToken ?? (await ensureToken(db, row.id));
  if (!token) return null;
  return { customerId: row.id, token, name: threadName(row), email: row.email, ref: row.ref };
}

// --- Reading ----------------------------------------------------------------

function rowToMessage(row: typeof messages.$inferSelect): Message {
  return {
    id: row.id,
    customerId: row.customerId,
    direction: row.direction === "in" ? "in" : "out",
    body: row.body,
    authorName: row.authorName,
    channel: row.channel === "web" ? "web" : "email",
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** A thread, oldest first: it reads as a conversation, not a log. */
export async function listMessages(customerId: number): Promise<Message[]> {
  const db = await getDb();
  if (!db || !Number.isInteger(customerId)) return [];
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.customerId, customerId))
    .orderBy(messages.createdAt, messages.id)
    .limit(200);
  return rows.map(rowToMessage);
}

export async function countUnreadMessages(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ n: count() })
    .from(messages)
    .where(and(eq(messages.direction, "in"), isNull(messages.readAt)));
  return Number(rows[0]?.n ?? 0);
}

export async function countUnreadForCustomer(customerId: number): Promise<number> {
  const db = await getDb();
  if (!db || !Number.isInteger(customerId)) return 0;
  const rows = await db
    .select({ n: count() })
    .from(messages)
    .where(
      and(
        eq(messages.customerId, customerId),
        eq(messages.direction, "in"),
        isNull(messages.readAt),
      ),
    );
  return Number(rows[0]?.n ?? 0);
}

export async function markThreadRead(customerId: number): Promise<void> {
  const db = await getDb();
  if (!db || !Number.isInteger(customerId)) return;
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.customerId, customerId),
        eq(messages.direction, "in"),
        isNull(messages.readAt),
      ),
    );
}

/**
 * The inbox: every customer we've exchanged messages with, newest first, with
 * their latest message and unread count. Three small indexed queries rather
 * than one DISTINCT ON, so it stays typed end to end; ids are serial, so the
 * highest id in a thread is its newest message.
 */
export async function listConversations(): Promise<Conversation[]> {
  const db = await getDb();
  if (!db) return [];

  const threads = await db
    .select({
      customerId: messages.customerId,
      lastId: max(messages.id),
      unread: count(
        sql`case when ${messages.direction} = 'in' and ${messages.readAt} is null then 1 end`,
      ),
    })
    .from(messages)
    .groupBy(messages.customerId)
    .orderBy(desc(max(messages.id)))
    .limit(200);
  if (!threads.length) return [];

  const lastIds = threads.map((t) => t.lastId).filter((id): id is number => id !== null);
  const [lastRows, customerRows] = await Promise.all([
    db.select().from(messages).where(inArray(messages.id, lastIds)),
    db
      .select()
      .from(customers)
      .where(
        inArray(
          customers.id,
          threads.map((t) => t.customerId),
        ),
      ),
  ]);

  const lastById = new Map(lastRows.map((row) => [row.id, row]));
  const customerById = new Map(customerRows.map((row) => [row.id, row]));

  const conversations: Conversation[] = [];
  for (const thread of threads) {
    const last = thread.lastId === null ? undefined : lastById.get(thread.lastId);
    const customer = customerById.get(thread.customerId);
    if (!last || !customer) continue;
    conversations.push({
      customerId: thread.customerId,
      name: threadName(customer),
      email: customer.email,
      status: customer.status,
      lastBody: last.body,
      lastDirection: last.direction === "in" ? "in" : "out",
      lastAt: last.createdAt.toISOString(),
      unread: Number(thread.unread ?? 0),
    });
  }
  return conversations;
}

// --- Writing ----------------------------------------------------------------

export type SendResult = { ok: boolean; error?: string; delivered?: boolean };

/**
 * Send a message to a customer and record it. The row is only written once the
 * email is away, so a failed send leaves the admin's text in the box to retry
 * rather than a message in the thread the customer never got. Without
 * RESEND_API_KEY there is no send to fail, and the message is recorded so the
 * flow still works on a keyless checkout.
 */
export async function sendMessageToCustomer(input: {
  customerId: number;
  body: string;
  authorName: string;
  authorUserId?: string | null;
}): Promise<SendResult> {
  const db = await getDb();
  if (!db) return { ok: false, error: "The database isn't configured." };

  const body = clampBody(input.body);
  if (!body) return { ok: false, error: "Write something first." };

  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.id, input.customerId))
    .limit(1);
  const customer = rows[0];
  if (!customer) return { ok: false, error: "That customer no longer exists." };
  if (!customer.email) {
    return { ok: false, error: "No email address on this customer, add one first." };
  }

  const token = await ensureToken(db, customer.id);
  if (!token) return { ok: false, error: "Couldn't open a thread for this customer." };

  const result = await sendCustomerMessage({
    to: customer.email,
    name: customer.name,
    ref: customer.ref,
    body,
    fromName: input.authorName,
    replyTo: replyToAddress(token) ?? undefined,
    replyUrl: replyPageUrl(token),
  });
  if (result?.error) {
    console.error("[messages] send failed", result.error);
    return { ok: false, error: "The email didn't send, try again in a moment." };
  }

  await db.insert(messages).values({
    customerId: customer.id,
    direction: "out",
    body,
    authorName: input.authorName,
    authorUserId: input.authorUserId ?? null,
    channel: "email",
    externalId: result?.messageId ?? "",
  });
  // Messaging someone is contact: keep them near the top of the customer list.
  await db.update(customers).set({ updatedAt: new Date() }).where(eq(customers.id, customer.id));

  return { ok: true, delivered: Boolean(result) };
}

/**
 * Record a reply from the customer, from either inbound route, and alert the
 * admin by email and push. Redelivered webhooks are dropped on externalId, so
 * Resend retrying can't double up the thread.
 */
export async function recordInboundMessage(input: {
  thread: Thread;
  body: string;
  channel: MessageChannel;
  externalId?: string;
}): Promise<SendResult> {
  const db = await getDb();
  if (!db) return { ok: false, error: "The database isn't configured." };

  const body = clampBody(input.body);
  if (!body) return { ok: false, error: "Write something first." };

  const externalId = input.externalId ?? "";
  if (externalId) {
    const seen = await db
      .select({ id: messages.id })
      .from(messages)
      .where(eq(messages.externalId, externalId))
      .limit(1);
    if (seen.length) return { ok: true };
  }

  // Light flood guard for the public reply page: a handful of messages a
  // minute is a conversation, a hundred is someone leaning on the endpoint.
  if (input.channel === "web") {
    const since = new Date(Date.now() - 10 * 60 * 1000);
    const recent = await db
      .select({ n: count() })
      .from(messages)
      .where(
        and(
          eq(messages.customerId, input.thread.customerId),
          eq(messages.direction, "in"),
          sql`${messages.createdAt} > ${since}`,
        ),
      );
    if (Number(recent[0]?.n ?? 0) >= 10) {
      return { ok: false, error: "That's a lot of messages at once, give us a moment to reply." };
    }
  }

  await db.insert(messages).values({
    customerId: input.thread.customerId,
    direction: "in",
    body,
    authorName: input.thread.name,
    channel: input.channel,
    externalId,
  });
  await db
    .update(customers)
    .set({ updatedAt: new Date() })
    .where(eq(customers.id, input.thread.customerId));

  const url = `${site.url}/admin/customers/${input.thread.customerId}`;
  // Neither alert may take the reply down with it: it is already recorded.
  await Promise.allSettled([
    sendInboundAlert({
      name: input.thread.name,
      email: input.thread.email,
      body,
      crmUrl: url,
    }),
    sendAdminPush({
      title: `Reply from ${input.thread.name}`,
      body: body.length > 120 ? `${body.slice(0, 120)}…` : body,
      url,
    }),
  ]);

  return { ok: true };
}
