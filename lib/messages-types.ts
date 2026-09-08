// Client-safe conversation types and constants. lib/messages.ts (server-only)
// re-exports these for server callers; client components import from here.

export type MessageDirection = "out" | "in";

/** How a message travelled. Outbound is always email; inbound is an email
 *  reply, or the tokenised reply page on the site. */
export type MessageChannel = "email" | "web";

/** Long enough for a real reply, short enough that one paste can't fill the
 *  column. Enforced on both the admin composer and the public reply form. */
export const MESSAGE_MAX_LENGTH = 5000;

export type Message = {
  id: number;
  customerId: number;
  direction: MessageDirection;
  body: string;
  authorName: string;
  channel: MessageChannel;
  /** Null on an unread inbound message; always null on outbound. */
  readAt: string | null;
  createdAt: string;
};

/** One row of the admin inbox: a customer plus their latest message. */
export type Conversation = {
  customerId: number;
  name: string;
  email: string;
  status: string;
  lastBody: string;
  lastDirection: MessageDirection;
  lastAt: string;
  unread: number;
};

/**
 * Marker line at the top of every outbound message email. Mail clients quote
 * the whole original underneath their "On … wrote:" header, so when the reply
 * comes back this line is the first thing in the quoted block: everything from
 * it down is history, not the customer's new words.
 */
export const REPLY_MARKER = "--- Please reply above this line ---";
