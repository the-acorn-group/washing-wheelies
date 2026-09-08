"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordInboundMessage, threadByToken } from "@/lib/messages";
import { MESSAGE_MAX_LENGTH } from "@/lib/messages-types";
import { parseForm, trimmed, type FormState } from "@/lib/form-state";

export type ReplyState = FormState & { sentAt?: number };

const schema = z.object({
  token: trimmed.min(1),
  message: trimmed
    .min(1, "Please write a message.")
    .max(MESSAGE_MAX_LENGTH, "That's longer than we can take, please trim it a little."),
});

/**
 * A customer replying from the link in one of our emails. The token in the
 * form is the whole of their authorisation and addresses exactly one thread,
 * so it is looked up server-side on every submission rather than trusted from
 * the page that rendered it.
 */
export async function submitReply(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return parsed.state;

  const thread = await threadByToken(parsed.data.token);
  if (!thread) return { error: "expired" };

  try {
    const result = await recordInboundMessage({
      thread,
      body: parsed.data.message,
      channel: "web",
    });
    if (!result.ok) return { error: result.error ?? "send-failed" };
  } catch (err) {
    console.error("[reply] submit failed", err);
    return { error: "send-failed" };
  }

  // Bring the new message into the thread above the box.
  revalidatePath(`/reply/${parsed.data.token}`);
  return { sentAt: Date.now() };
}
