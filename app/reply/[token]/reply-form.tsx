"use client";

import { useActionState } from "react";
import { site } from "@/lib/site";
import { MESSAGE_MAX_LENGTH } from "@/lib/messages-types";
import { SubmitButton } from "../../_components/submit-button";
import { submitReply, type ReplyState } from "./actions";

export function ReplyForm({ token }: { token: string }) {
  const [state, formAction] = useActionState<ReplyState, FormData>(submitReply, {});
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <>
      {state.error === "expired" && (
        <p className="mb-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          This link has stopped working. Email us at{" "}
          <a href={site.emailHref} className="underline">
            {site.email}
          </a>{" "}
          and we&rsquo;ll pick it up from there.
        </p>
      )}
      {state.error && state.error !== "expired" && (
        <p className="mb-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          {state.error === "send-failed"
            ? "Something went wrong sending that. Please try again in a moment."
            : state.error}
        </p>
      )}
      {state.sentAt && !state.error && (
        <p className="mb-4 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 px-4 py-3 text-[14px]">
          Thanks, that&rsquo;s with us. We usually reply within one business day.
        </p>
      )}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div>
          <label
            htmlFor="message"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            Your reply
          </label>
          <textarea
            // Remount once it's sent so the box empties; a failure keeps the
            // words, they shouldn't have to type them twice.
            key={state.sentAt ?? 0}
            id="message"
            name="message"
            rows={6}
            required
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder="Write your reply…"
            className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white resize-y"
          />
          {fieldErrors.message?.[0] && (
            <p className="mt-1.5 text-[13px] text-red-700">{fieldErrors.message[0]}</p>
          )}
        </div>

        <div className="pt-1">
          <SubmitButton pendingLabel="Sending…">
            Send reply <span aria-hidden>→</span>
          </SubmitButton>
        </div>
      </form>
    </>
  );
}
