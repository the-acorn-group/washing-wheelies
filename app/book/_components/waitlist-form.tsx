"use client";

import { useActionState } from "react";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { SubmitButton } from "@/app/_components/submit-button";
import { joinWaitlist } from "../actions";

export function WaitlistForm({
  postcode,
  buttonClass,
}: {
  postcode: string;
  buttonClass: string;
}) {
  const [state, formAction] = useActionState(joinWaitlist, EMPTY_FORM_STATE);

  return (
    <>
      <form action={formAction} className="mt-3 flex gap-2">
        <input type="hidden" name="postcode" value={postcode} />
        <input
          type="email"
          name="email"
          placeholder="you@example.com"
          required
          className="flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
        />
        <SubmitButton className={buttonClass}>Notify me</SubmitButton>
      </form>
      {state.fieldErrors?.email?.[0] && (
        <p className="mt-1.5 text-[13px] text-red-700">{state.fieldErrors.email[0]}</p>
      )}
    </>
  );
}
