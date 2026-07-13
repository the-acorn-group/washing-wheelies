"use client";

import { useActionState } from "react";
import { completePasswordReset, type LoginState } from "../actions";
import { SubmitButton } from "@/app/_components/submit-button";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState<LoginState, FormData>(completePasswordReset, {});

  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[14px] text-rose-900">
          {state.error}
        </p>
      )}
      <input type="hidden" name="token" value={token} />
      <div>
        <label
          htmlFor="password"
          className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
        >
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
        />
      </div>
      <SubmitButton
        pendingLabel="Saving…"
        className="w-full rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
      >
        Set new password
      </SubmitButton>
    </form>
  );
}
