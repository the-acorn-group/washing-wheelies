"use client";

import Link from "next/link";
import { useActionState } from "react";
import { site } from "@/lib/site";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { Field } from "@/app/_components/field";
import { SubmitButton } from "@/app/_components/submit-button";
import { submitBooking } from "../actions";

export function DetailsForm({
  draftToken,
  postcode,
  address,
}: {
  draftToken: string;
  postcode: string;
  address: string;
}) {
  const [state, formAction] = useActionState(submitBooking, EMPTY_FORM_STATE);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <>
      {state.error && (
        <p className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          Something went wrong confirming your booking. Please try again, or call us on{" "}
          <a href={site.phoneHref} className="underline">
            {site.phone}
          </a>
          .
        </p>
      )}

      <form action={formAction} className="mt-7 space-y-4">
        <input type="hidden" name="draftToken" value={draftToken} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="firstName"
            name="firstName"
            label="First name"
            autoComplete="given-name"
            required
            error={fieldErrors.firstName?.[0]}
          />
          <Field
            id="lastName"
            name="lastName"
            label="Last name"
            autoComplete="family-name"
            required
            error={fieldErrors.lastName?.[0]}
          />
        </div>

        <Field
          id="email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          required
          error={fieldErrors.email?.[0]}
        />

        <Field
          id="phone"
          name="phone"
          type="tel"
          label="Mobile"
          autoComplete="tel"
          required
          error={fieldErrors.phone?.[0]}
        />

        <Field
          id="address"
          name="address"
          label="Address"
          hint={`Postcode ${postcode || "-"} (we'll match this to your bin collection)`}
          autoComplete="street-address"
          defaultValue={address}
          required
          error={fieldErrors.address?.[0]}
        />

        <div>
          <label
            htmlFor="notes"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            Access notes <span className="font-normal text-(--brand-forest-deep)/50">(optional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            placeholder="e.g. side gate code, where the bins live, dogs in the garden…"
            className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white resize-y"
          />
        </div>

        <p className="pt-2 text-[12.5px] text-(--brand-forest-deep)/55">
          By submitting you agree to our{" "}
          <Link href="/terms" className="underline" target="_blank">
            terms
          </Link>{" "}
          and our{" "}
          <Link href="/privacy" className="underline" target="_blank">
            privacy policy
          </Link>
          .
        </p>

        <div className="flex items-center justify-between gap-3 md:pt-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
          <Link
            href="/book/when"
            className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
          >
            ← Back
          </Link>
          <SubmitButton pendingLabel="Sending…">
            Confirm booking <span aria-hidden>→</span>
          </SubmitButton>
        </div>
      </form>
    </>
  );
}
