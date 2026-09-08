"use client";

import { useActionState } from "react";
import { addNote, saveCustomerDetails, type SaveState } from "../../../actions";
import { SubmitButton } from "@/app/_components/submit-button";
import { STATUS_LABELS, inputClass, labelClass } from "@/lib/admin-ui";
import { CUSTOMER_PLANS, CUSTOMER_STATUSES, PLAN_LABELS } from "@/lib/crm-types";
import type { Customer } from "@/lib/crm";

export function DetailsForm({ customer }: { customer: Customer }) {
  const [state, action] = useActionState<SaveState, FormData>(saveCustomerDetails, {});

  return (
    <form action={action} className="rounded-md border border-black/10 bg-white p-5 space-y-4">
      <input type="hidden" name="id" value={customer.id} />
      <h2 className="font-semibold text-[16px]">Details</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={labelClass}>
            Name
          </label>
          <input id="name" name="name" defaultValue={customer.name} className={inputClass} />
        </div>
        <div>
          <label htmlFor="businessName" className={labelClass}>
            Business name
          </label>
          <input
            id="businessName"
            name="businessName"
            defaultValue={customer.businessName}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={customer.email}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={customer.phone}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div>
          <label htmlFor="address" className={labelClass}>
            Address
          </label>
          <input
            id="address"
            name="address"
            defaultValue={customer.address}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="postcode" className={labelClass}>
            Postcode
          </label>
          <input
            id="postcode"
            name="postcode"
            defaultValue={customer.postcode}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select id="status" name="status" defaultValue={customer.status} className={inputClass}>
            {CUSTOMER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="plan" className={labelClass}>
            Plan
          </label>
          <select id="plan" name="plan" defaultValue={customer.plan} className={inputClass}>
            {CUSTOMER_PLANS.map((p) => (
              <option key={p} value={p}>
                {PLAN_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="collectionDay" className={labelClass}>
            Collection day
          </label>
          <input
            id="collectionDay"
            name="collectionDay"
            defaultValue={customer.collectionDay}
            placeholder="e.g. Tuesday (week 2)"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="accessNotes" className={labelClass}>
          Access notes
        </label>
        <textarea
          id="accessNotes"
          name="accessNotes"
          rows={3}
          defaultValue={customer.accessNotes}
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="pt-1 flex items-center gap-3">
        <SubmitButton
          pendingLabel="Saving…"
          className="rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14.5px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
        >
          Save details
        </SubmitButton>
        {state.savedAt && !state.error && (
          <span className="text-[13.5px] text-emerald-700 font-medium">Saved ✓</span>
        )}
        {state.error && <span className="text-[13.5px] text-rose-700">{state.error}</span>}
      </div>
    </form>
  );
}

export function NoteForm({ customerId }: { customerId: number }) {
  const [state, action] = useActionState<SaveState, FormData>(addNote, {});

  return (
    <form action={action} className="rounded-md border border-black/10 bg-white p-5">
      <input type="hidden" name="id" value={customerId} />
      <label htmlFor="note" className="font-semibold text-[16px] block">
        Add a note
      </label>
      <textarea
        // Remount on save so the box clears once the note lands in History.
        key={state.savedAt ?? 0}
        id="note"
        name="note"
        rows={3}
        required
        placeholder="e.g. Called about moving to monthly…"
        className={`mt-3 ${inputClass} resize-y`}
      />
      <div className="mt-3 flex items-center gap-3">
        <SubmitButton
          pendingLabel="Adding…"
          className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2 text-[14px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60 transition-opacity"
        >
          Add note
        </SubmitButton>
        {state.error && <span className="text-[13.5px] text-rose-700">{state.error}</span>}
      </div>
    </form>
  );
}
