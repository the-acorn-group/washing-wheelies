import { useState, type FormEvent, type ReactNode } from "react";
import { actions } from "astro:actions";
import { authClient } from "@/lib/auth-client";
import {
  authButtonClass as buttonClass,
  authErrorClass,
  authInputClass as inputClass,
  authLabelClass as labelClass,
} from "@/lib/auth-ui";

// The admin auth screens. Sign-in, password reset and the reset completion all
// go through the Better Auth browser client so the session cookie is set by a
// real /api/auth response — the job the nextCookies() plugin did for Next
// server actions. Only the one-time owner bootstrap needs the server (there's
// no session yet to authorise creating a user), so that stays an action.

function ErrorNote({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p className={authErrorClass}>{error}</p>;
}

function SubmitButton({ pending, pendingLabel, children }: {
  pending: boolean;
  pendingLabel: string;
  children: ReactNode;
}) {
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass}>
      {pending ? pendingLabel : children}
    </button>
  );
}

export function LoginForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    setPending(true);
    setError(null);

    const { error: signInError } = await authClient.signIn.email({
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    });

    if (signInError) {
      setPending(false);
      setError("Wrong email or password, try again.");
      return;
    }
    window.location.href = "/admin";
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ErrorNote error={error} />
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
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
      <SubmitButton pending={pending} pendingLabel="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}

export function SetupForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    setPending(true);
    setError(null);

    const { error: createError } = await actions.admin.bootstrapOwner({
      name: String(data.get("name") ?? "").trim(),
      email,
      password,
    });

    if (createError) {
      setPending(false);
      setError(createError.message);
      return;
    }

    // Account exists now — sign in through the client so the cookie is set.
    const { error: signInError } = await authClient.signIn.email({ email, password });
    if (signInError) {
      setPending(false);
      setError("Account created, but sign-in failed — try logging in.");
      return;
    }
    window.location.href = "/admin";
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ErrorNote error={error} />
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
        <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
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
      <SubmitButton pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    if (!email) {
      setError("Enter your email address.");
      return;
    }

    setPending(true);
    setError(null);

    // Always reports success — Better Auth only sends the email if the account
    // exists, so this can't be used to probe which emails have accounts.
    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/admin/reset-password",
    });

    setPending(false);
    if (resetError) {
      console.error("[admin] password reset request failed", resetError);
      setError("Couldn't send the reset email — try again in a minute.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900">
        If that email has an account, a reset link is on its way. It works for one hour.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ErrorNote error={error} />
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
      </div>
      <SubmitButton pending={pending} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }

    setPending(true);
    setError(null);

    const { error: resetError } = await authClient.resetPassword({ newPassword: password, token });

    if (resetError) {
      setPending(false);
      setError("This reset link has expired — request a new one.");
      return;
    }
    window.location.href = "/admin/login?reset=1";
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ErrorNote error={error} />
      <div>
        <label htmlFor="password" className={labelClass}>
          New password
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
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Set new password
      </SubmitButton>
    </form>
  );
}
