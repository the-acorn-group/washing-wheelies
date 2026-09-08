"use client";

import { useActionState } from "react";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { SubmitButton } from "@/app/_components/submit-button";
import { emailQuote } from "../actions";

export function QuoteForm({ draftToken, total }: { draftToken: string; total: number }) {
  const [state, formAction] = useActionState(emailQuote, EMPTY_FORM_STATE);

  return (
    <>
      <p className="text-[14px] font-medium text-(--brand-forest-deep)">
        Want your quote emailed to you?
      </p>
      <p className="mt-1 text-[13px] text-(--brand-forest-deep)/70">
        We&rsquo;ll send your £{total} quote and a link to pick up where you left off. No card
        needed.
      </p>
      <form action={formAction} className="mt-3 flex gap-2">
        <input type="hidden" name="draftToken" value={draftToken} />
        <input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          autoComplete="email"
          className="min-w-0 flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
        />
        <SubmitButton
          pendingLabel="Sending…"
          className="shrink-0 rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
        >
          Email quote
        </SubmitButton>
      </form>
      {(state.fieldErrors?.email?.[0] || state.error) && (
        <p className="mt-1.5 text-[13px] text-red-700">
          {state.fieldErrors?.email?.[0] ?? state.error}
        </p>
      )}
    </>
  );
}
