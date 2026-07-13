"use client";

import { useActionState } from "react";
import { addTeamMember, removeTeamMember, type SaveState } from "../../actions";
import { SubmitButton } from "@/app/_components/submit-button";
import { inputClass, labelClass } from "@/lib/admin-ui";

export function AddMemberForm() {
  const [state, action] = useActionState<SaveState, FormData>(addTeamMember, {});

  return (
    <form
      // Remount on save so the fields clear once the member appears above.
      key={state.savedAt ?? 0}
      action={action}
      className="rounded-md border border-black/10 bg-white p-5 space-y-4"
    >
      <h2 className="font-semibold text-[16px]">Add a team member</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="member-name" className={labelClass}>
            Name
          </label>
          <input id="member-name" name="name" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="member-email" className={labelClass}>
            Email
          </label>
          <input id="member-email" name="email" type="email" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="member-password" className={labelClass}>
            Password
          </label>
          <input
            id="member-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={inputClass}
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton
          pendingLabel="Adding…"
          className="rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14.5px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
        >
          Add team member
        </SubmitButton>
        {state.error && <span className="text-[13.5px] text-rose-700">{state.error}</span>}
      </div>
      <p className="text-[13px] text-(--brand-forest-deep)/60">
        Share the password with them privately — they can change it later via
        &ldquo;Forgot your password?&rdquo; on the login page.
      </p>
    </form>
  );
}

export function RemoveMemberButton({ userId, name }: { userId: string; name: string }) {
  const [state, action] = useActionState<SaveState, FormData>(removeTeamMember, {});

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Remove ${name}'s access? This can't be undone.`)) e.preventDefault();
      }}
      className="inline-flex items-center gap-2"
    >
      <input type="hidden" name="userId" value={userId} />
      {state.error && <span className="text-[13px] text-rose-700">{state.error}</span>}
      <SubmitButton
        pendingLabel="Removing…"
        className="text-[13.5px] text-rose-700 hover:text-rose-900 underline disabled:opacity-60"
      >
        Remove
      </SubmitButton>
    </form>
  );
}
