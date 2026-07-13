"use client";

import { useActionState } from "react";
import { requestPasswordReset, type SaveState } from "../actions";
import { SubmitButton } from "@/app/_components/submit-button";

export function ForgotPasswordForm() {
  const [state, action] = useActionState<SaveState, FormData>(requestPasswordReset, {});

  if (state.savedAt && !state.error) {
    return (
      <p className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[14px] text-emerald-900">
        If that email has an account, a reset link is on its way. It works for one hour.
      </p>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[14px] text-rose-900">
          {state.error}
        </p>
      )}
      <div>
        <label
          htmlFor="email"
          className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
        />
      </div>
      <SubmitButton
        pendingLabel="Sending…"
        className="w-full rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
      >
        Send reset link
      </SubmitButton>
    </form>
  );
}
