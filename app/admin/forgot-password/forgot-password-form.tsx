"use client";

import { useActionState } from "react";
import { requestPasswordReset, type SaveState } from "../actions";
import { SubmitButton } from "@/app/_components/submit-button";
import {
  authButtonClass,
  authErrorClass,
  authInputClass,
  authLabelClass,
} from "../_components/auth-ui";

export function ForgotPasswordForm() {
  const [state, action] = useActionState<SaveState, FormData>(requestPasswordReset, {});

  if (state.savedAt && !state.error) {
    return (
      <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900">
        If that email has an account, a reset link is on its way. It works for one hour.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {state.error && <p className={authErrorClass}>{state.error}</p>}
      <div>
        <label htmlFor="email" className={authLabelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={authInputClass}
        />
      </div>
      <SubmitButton pendingLabel="Sending…" className={authButtonClass}>
        Send reset link
      </SubmitButton>
    </form>
  );
}
