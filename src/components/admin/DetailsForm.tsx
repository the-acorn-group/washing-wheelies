import { useState, type FormEvent } from "react";
import { actions } from "astro:actions";
import { STATUS_LABELS, inputClass, labelClass } from "@/lib/admin-ui";
import { CUSTOMER_PLANS, CUSTOMER_STATUSES, PLAN_LABELS } from "@/lib/crm-types";
import type { Customer } from "@/lib/crm-types";

// Kept as a React island: it's a stateful form with inline save feedback, and
// the admin was already a small React app. Was useActionState over a Next
// server action; now it calls the Astro action directly, which lets it stay
// reload-free without revalidatePath.
export default function DetailsForm({ customer }: { customer: Customer }) {
  const [pending, setPending] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    setPending(true);
    setError(null);

    const { error: actionError } = await actions.admin.saveCustomer({
      id: customer.id,
      name: String(form.get("name") ?? ""),
      businessName: String(form.get("businessName") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      address: String(form.get("address") ?? ""),
      postcode: String(form.get("postcode") ?? ""),
      plan: String(form.get("plan") ?? "monthly") as Customer["plan"],
      status: String(form.get("status") ?? "lead") as Customer["status"],
      collectionDay: String(form.get("collectionDay") ?? ""),
      accessNotes: String(form.get("accessNotes") ?? ""),
    });

    setPending(false);
    if (actionError) {
      setError(actionError.message);
      setSavedAt(null);
    } else {
      setSavedAt(Date.now());
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-md border border-black/10 bg-white p-5 space-y-4">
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
          <input id="address" name="address" defaultValue={customer.address} className={inputClass} />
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
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14.5px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
        >
          {pending ? "Saving…" : "Save details"}
        </button>
        {savedAt && !error && (
          <span className="text-[13.5px] text-emerald-700 font-medium">Saved ✓</span>
        )}
        {error && <span className="text-[13.5px] text-rose-700">{error}</span>}
      </div>
    </form>
  );
}
