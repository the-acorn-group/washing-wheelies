"use client";

import { useActionState, useEffect } from "react";
import { markMessagesRead, sendMessage, type SaveState } from "../../../actions";
import { SubmitButton } from "@/app/_components/submit-button";
import { MESSAGE_MAX_LENGTH } from "@/lib/messages-types";
import { inputClass } from "@/lib/admin-ui";

/** Composer under the thread. Sending is a real email, so the box only clears
 *  once the action comes back happy. */
export function MessageComposer({ customerId }: { customerId: number }) {
  const [state, action] = useActionState<SaveState, FormData>(sendMessage, {});

  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="id" value={customerId} />
      <label htmlFor="body" className="sr-only">
        Message
      </label>
      <textarea
        // Remount on a successful send so the box empties; a failed one keeps
        // what was typed.
        key={state.savedAt ?? 0}
        id="body"
        name="body"
        rows={3}
        required
        maxLength={MESSAGE_MAX_LENGTH}
        placeholder="Write to this customer…"
        className={`${inputClass} resize-y`}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SubmitButton
          pendingLabel="Sending…"
          className="rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14.5px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
        >
          Send message
        </SubmitButton>
        {state.savedAt && !state.error && (
          <span className="text-[13.5px] text-emerald-700 font-medium">Sent ✓</span>
        )}
        {state.error && <span className="text-[13.5px] text-rose-700">{state.error}</span>}
      </div>
    </form>
  );
}

/**
 * Opening the customer's page counts as reading their replies. Runs once, and
 * only when there is something unread: the action revalidates, which re-renders
 * this with unread at 0 and stops it going round again.
 */
export function MarkRead({ customerId, unread }: { customerId: number; unread: number }) {
  useEffect(() => {
    if (unread > 0) markMessagesRead(customerId);
  }, [customerId, unread]);

  return null;
}
