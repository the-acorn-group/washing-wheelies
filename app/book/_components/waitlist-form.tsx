"use client";

import { useActionState } from "react";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { SubmitButton } from "@/app/_components/submit-button";
import { joinWaitlist } from "../actions";

const fieldClass =
  "rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white";

/**
 * The waitlist: an email, and the postcode it is for. The booking form hands
 * the postcode over when it turns someone away (?postcode=), so it is usually
 * known; where it isn't, it is asked for here too.
 */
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
      <form action={formAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
        {postcode ? (
          <input type="hidden" name="postcode" value={postcode} />
        ) : (
          <input
            name="postcode"
            aria-label="Your postcode"
            placeholder="Your postcode"
            autoComplete="postal-code"
            maxLength={12}
            className={`${fieldClass} uppercase placeholder:normal-case sm:w-40`}
          />
        )}
        <input
          type="email"
          name="email"
          aria-label="Your email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          className={`${fieldClass} flex-1`}
        />
        <SubmitButton className={buttonClass}>Notify me</SubmitButton>
      </form>
      {state.fieldErrors?.email?.[0] && (
        <p className="mt-1.5 text-[13px] text-red-700">{state.fieldErrors.email[0]}</p>
      )}
    </>
  );
}
