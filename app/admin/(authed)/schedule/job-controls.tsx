"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import {
  JOB_STATUS_BADGE_CLASSES,
  JOB_STATUS_LABELS,
  inputClass,
  labelClass,
} from "@/lib/admin-ui";
import { JOB_STATUSES, type JobStatus } from "@/lib/crm-types";
import { SubmitButton } from "@/app/_components/submit-button";
import type { SaveState } from "../../actions";
import { bookJob, removeJob, setJobPaid, setJobStatus, topUpRound } from "./actions";

// Inline job controls. Every one applies optimistically and persists through a
// server action, so working down a round sheet never costs a page navigation.

// The same chevron the customer status select uses, inlined so the two
// controls sit identically in a row.
const selectChrome =
  "appearance-none rounded-full border-0 px-2.5 py-1 pr-6 text-[12.5px] font-medium outline-none focus:ring-2 focus:ring-(--brand-forest-deep)/30 disabled:opacity-60 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%226%22 viewBox=%220 0 8 6%22><path d=%22M1 1l3 3 3-3%22 fill=%22none%22 stroke=%22black%22 stroke-opacity=%220.45%22 stroke-width=%221.5%22 stroke-linecap=%22round%22/></svg>')] bg-no-repeat bg-[position:right_0.6rem_center]";

export function JobStatusSelect({ id, status }: { id: number; status: JobStatus }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);

  return (
    <select
      value={shown}
      disabled={pending}
      aria-label="Clean status"
      onChange={(event) => {
        const next = event.target.value as JobStatus;
        startTransition(async () => {
          setShown(next);
          await setJobStatus(id, next);
        });
      }}
      className={`${selectChrome} cursor-pointer ${JOB_STATUS_BADGE_CLASSES[shown]}`}
    >
      {JOB_STATUSES.map((s) => (
        <option key={s} value={s}>
          {JOB_STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

/** Paid/unpaid for one clean. Only meaningful once the work is done. */
export function JobPaidToggle({
  id,
  paid,
  disabled,
}: {
  id: number;
  paid: boolean;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(paid);

  return (
    <button
      type="button"
      disabled={pending || disabled}
      aria-pressed={shown}
      title={disabled ? "Mark the clean done first" : shown ? "Mark unpaid" : "Mark paid"}
      onClick={() =>
        startTransition(async () => {
          setShown(!shown);
          await setJobPaid(id, !shown);
        })
      }
      className={`rounded-full px-2.5 py-1 text-[12.5px] font-medium  disabled:opacity-40 ${
        shown
          ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
          : "bg-black/5 text-(--brand-forest-deep)/60 hover:bg-black/10"
      }`}
    >
      {shown ? "Paid" : "Unpaid"}
    </button>
  );
}

/**"Book a clean" for one customer, used on the customer detail page. */
export function BookJobForm({
  customerId,
  defaultDate,
  defaultPrice,
}: {
  customerId: number;
  defaultDate: string;
  defaultPrice: number;
}) {
  const [state, action] = useActionState<SaveState, FormData>(bookJob, {});

  return (
    <form action={action} className="mt-4 border-t border-black/5 pt-4">
      <input type="hidden" name="customerId" value={customerId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end">
        <div>
          <label htmlFor="scheduledFor" className={labelClass}>
            Next clean
          </label>
          <input
            // Remount on save so the row resets to the suggested next date.
            key={state.savedAt ?? 0}
            id="scheduledFor"
            name="scheduledFor"
            type="date"
            required
            defaultValue={defaultDate}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="price" className={labelClass}>
            Price
          </label>
          <input
            key={state.savedAt ?? 0}
            id="price"
            name="price"
            type="number"
            min="0"
            step="1"
            defaultValue={defaultPrice || ""}
            placeholder="£"
            className={`${inputClass} tabular-nums`}
          />
        </div>
        <SubmitButton
          pendingLabel="Booking…"
          className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60"
        >
          Book clean
        </SubmitButton>
      </div>
      {state.error && <p className="mt-2 text-[13.5px] text-rose-700">{state.error}</p>}
    </form>
  );
}

/** Deletes one clean. Confirmed client-side because it is not undoable. */
export function RemoveJobButton({ id }: { id: number }) {
  const [state, action] = useActionState<SaveState, FormData>(removeJob, {});

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Remove this clean from the schedule?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        pendingLabel="…"
        title={state.error ?? "Remove this clean"}
        className="rounded-md px-2 py-1 text-[13px] text-(--brand-forest-deep)/45 hover:bg-black/5 hover:text-rose-700 disabled:opacity-50"
      >
        Remove
      </SubmitButton>
    </form>
  );
}

/** Generates the next few weeks of the 4-weekly round in one press. */
export function TopUpRoundButton({ weeks = 8 }: { weeks?: number }) {
  const [state, action] = useActionState<SaveState, FormData>(topUpRound, {});

  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="weeks" value={weeks} />
      <SubmitButton
        pendingLabel="Booking…"
        className="rounded-md bg-(--brand-forest-deep) px-4 py-2 text-[14px] font-medium text-white hover:bg-black disabled:opacity-60"
      >
        Top up round
      </SubmitButton>
      {state.message && !state.error && (
        <span className="text-[13.5px] font-medium text-emerald-700">{state.message}</span>
      )}
      {state.error && <span className="text-[13.5px] text-rose-700">{state.error}</span>}
    </form>
  );
}
