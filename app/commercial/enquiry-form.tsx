"use client";

import Link from "next/link";
import { useActionState } from "react";
import { site } from "@/lib/site";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { Field } from "../_components/field";
import { SubmitButton } from "../_components/submit-button";
import { submitEnquiry } from "./actions";

export function EnquiryForm() {
  const [state, formAction] = useActionState(submitEnquiry, EMPTY_FORM_STATE);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <>
      {state.error && (
        <p className="mt-8 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          Something went wrong sending your enquiry. Please try again, or email us at{" "}
          <a href={site.emailHref} className="underline">
            {site.email}
          </a>
          .
        </p>
      )}

      <form action={formAction} className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="businessName"
            name="businessName"
            label="Business name"
            required
            autoComplete="organization"
            error={fieldErrors.businessName?.[0]}
          />
          <Field
            id="contactName"
            name="contactName"
            label="Contact name"
            required
            autoComplete="name"
            error={fieldErrors.contactName?.[0]}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="email"
            name="email"
            type="email"
            label="Email"
            required
            autoComplete="email"
            error={fieldErrors.email?.[0]}
          />
          <Field
            id="phone"
            name="phone"
            type="tel"
            label="Phone"
            required
            autoComplete="tel"
            error={fieldErrors.phone?.[0]}
          />
        </div>

        <Field
          id="address"
          name="address"
          label="Site address"
          hint="Including postcode. For multi-site, list them all or just say so"
          required
          autoComplete="street-address"
          error={fieldErrors.address?.[0]}
        />

        <Field
          id="binSummary"
          name="binSummary"
          label="Bins and sizes"
          hint="e.g. 2× 1100L Eurobins, 1× food caddy"
          required
          error={fieldErrors.binSummary?.[0]}
        />

        <div>
          <label
            htmlFor="frequency"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            How often
          </label>
          <select
            id="frequency"
            name="frequency"
            defaultValue=""
            required
            className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
          >
            <option value="" disabled>
              Select…
            </option>
            <option>Weekly</option>
            <option>Fortnightly</option>
            <option>Monthly</option>
            <option>One-off</option>
            <option>Not sure, recommend something</option>
          </select>
          {fieldErrors.frequency?.[0] && (
            <p className="mt-1.5 text-[13px] text-red-700">{fieldErrors.frequency[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="notes"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            Notes <span className="font-normal text-(--brand-forest-deep)/50">(optional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            placeholder="Access constraints, current arrangements, anything else useful…"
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

        <div className="pt-2">
          <SubmitButton pendingLabel="Sending…">
            Send enquiry <span aria-hidden>→</span>
          </SubmitButton>
        </div>
      </form>
    </>
  );
}
