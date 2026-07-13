"use client";

import { useActionState } from "react";
import { completePasswordReset, type LoginState } from "../actions";
import { SubmitButton } from "@/app/_components/submit-button";
import {
  authButtonClass,
  authErrorClass,
  authInputClass,
  authLabelClass,
} from "../_components/auth-ui";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState<LoginState, FormData>(completePasswordReset, {});

  return (
    <form action={action} className="space-y-4">
      {state.error && <p className={authErrorClass}>{state.error}</p>}
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className={authLabelClass}>
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={authInputClass}
        />
      </div>
      <SubmitButton pendingLabel="Saving…" className={authButtonClass}>
        Set new password
      </SubmitButton>
    </form>
  );
}
