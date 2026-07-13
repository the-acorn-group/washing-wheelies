"use client";

import { useActionState } from "react";
import { login, setupOwner, type LoginState } from "../actions";
import { SubmitButton } from "@/app/_components/submit-button";

const labelClass = "block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2";
const inputClass =
  "w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white";
const buttonClass =
  "w-full rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black disabled:opacity-60 transition-opacity";

function ErrorNote({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[14px] text-rose-900">
      {error}
    </p>
  );
}

export function LoginForm() {
  const [state, action] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="mt-6 space-y-4">
      <ErrorNote error={state.error} />
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </div>
      <SubmitButton pendingLabel="Logging in…" className={buttonClass}>
        Log in
      </SubmitButton>
    </form>
  );
}

export function SetupForm() {
  const [state, action] = useActionState<LoginState, FormData>(setupOwner, {});

  return (
    <form action={action} className="mt-6 space-y-4">
      <ErrorNote error={state.error} />
      <div>
        <label htmlFor="name" className={labelClass}>
          Your name
        </label>
        <input id="name" name="name" required autoComplete="name" className={inputClass} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClass}
        />
      </div>
      <SubmitButton pendingLabel="Creating account…" className={buttonClass}>
        Create account
      </SubmitButton>
    </form>
  );
}
