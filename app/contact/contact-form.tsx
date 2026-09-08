"use client";

import Link from "next/link";
import { useActionState } from "react";
import { site } from "@/lib/site";
import { EMPTY_FORM_STATE } from "@/lib/form-state";
import { Field } from "../_components/field";
import { SubmitButton } from "../_components/submit-button";
import { submitContact } from "./actions";

const SUBJECTS = [
  "General enquiry",
  "Booking question",
  "Feedback or complaint",
  "Press / PR",
  "Partnership",
  "Other",
];

export function ContactForm() {
  const [state, formAction] = useActionState(submitContact, EMPTY_FORM_STATE);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <>
      {state.error && (
        <p className="mb-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          Something went wrong sending your message. Please try again, or email us at{" "}
          <a href={site.emailHref} className="underline">
            {site.email}
          </a>
          .
        </p>
      )}

      <form action={formAction} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="name"
            name="name"
            label="Your name"
            autoComplete="name"
            required
            error={fieldErrors.name?.[0]}
          />
          <Field
            id="email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            required
            error={fieldErrors.email?.[0]}
          />
        </div>

        <Field id="phone" name="phone" type="tel" label="Phone" autoComplete="tel" />

        <div>
          <label
            htmlFor="subject"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            What&apos;s it about
          </label>
          <select
            id="subject"
            name="subject"
            defaultValue=""
            required
            className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
          >
            <option value="" disabled>
              Select…
            </option>
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {fieldErrors.subject?.[0] && (
            <p className="mt-1.5 text-[13px] text-red-700">{fieldErrors.subject[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="message"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            Message
          </label>
          <textarea
            id="message"
            name="message"
            rows={6}
            required
            placeholder="What can we help with?"
            className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white resize-y"
          />
          {fieldErrors.message?.[0] && (
            <p className="mt-1.5 text-[13px] text-red-700">{fieldErrors.message[0]}</p>
          )}
        </div>

        <p className="pt-2 text-[12.5px] text-(--brand-forest-deep)/55">
          By submitting you agree to our{" "}
          <Link href="/privacy" className="underline" target="_blank">
            privacy policy
          </Link>
          .
        </p>

        <div className="pt-2">
          <SubmitButton pendingLabel="Sending…">
            Send message <span aria-hidden>→</span>
          </SubmitButton>
        </div>
      </form>
    </>
  );
}
