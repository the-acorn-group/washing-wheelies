"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { SubmitButton } from "@/app/_components/submit-button";
import { inputClass, labelClass } from "@/lib/admin-ui";
import type { SaveState } from "../../actions";
import { addTask, removeTask, setTaskDone } from "./actions";

/**
 * The tick box. Optimistic, so working down a list feels instant even though
 * every tick is a round trip; the row it sits in is re-fetched by the action's
 * revalidate, which is what eventually moves a done task out of the open view.
 */
export function TaskCheckbox({ id, done }: { id: number; done: boolean }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(done);

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={shown}
      aria-label={shown ? "Mark as not done" : "Mark as done"}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setShown(!shown);
          await setTaskDone(id, !shown);
        })
      }
      className={`mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-md border  disabled:opacity-60 ${
        shown
          ? "border-(--brand-forest) bg-(--brand-forest) text-white"
          : "border-black/25 bg-white hover:border-(--brand-forest-deep)/60"
      }`}
    >
      {shown && (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path
            d="M2.5 6.3l2.4 2.4L9.5 3.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}

/**
 * Add a task.`customerId` fixes it to one customer (the detail page); leave
 * it out on the tasks page for a standalone to-do.
 */
export function AddTaskForm({
  customerId,
  compact = false,
}: {
  customerId?: number;
  compact?: boolean;
}) {
  const [state, action] = useActionState<SaveState, FormData>(addTask, {});
  // Remount the fields on save so the form clears once the task lands.
  const resetKey = state.savedAt ?? 0;

  return (
    <form
      action={action}
      className={compact ? "mt-3" : "rounded-lg border border-black/10 bg-white p-5"}
    >
      {customerId && <input type="hidden" name="customerId" value={customerId} />}
      {!compact && <h2 className="font-semibold text-[16px]">Add a task</h2>}

      <div
        className={`grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end ${compact ? "" : "mt-3"}`}
      >
        <div>
          <label htmlFor={`task-title-${customerId ?? "all"}`} className={labelClass}>
            Task
          </label>
          <input
            key={resetKey}
            id={`task-title-${customerId ?? "all"}`}
            name="title"
            required
            placeholder="e.g. Chase October payment"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`task-due-${customerId ?? "all"}`} className={labelClass}>
            Due
          </label>
          <input
            key={resetKey}
            id={`task-due-${customerId ?? "all"}`}
            name="dueOn"
            type="date"
            className={inputClass}
          />
        </div>
        <SubmitButton
          pendingLabel="Adding…"
          className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60"
        >
          Add task
        </SubmitButton>
      </div>
      {state.error && <p className="mt-2 text-[13.5px] text-rose-700">{state.error}</p>}
    </form>
  );
}

export function RemoveTaskButton({ id }: { id: number }) {
  const [, action] = useActionState<SaveState, FormData>(removeTask, {});

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Delete this task?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        pendingLabel="…"
        className="rounded-md px-2 py-1 text-[13px] text-(--brand-forest-deep)/45 hover:bg-black/5 hover:text-rose-700 disabled:opacity-50"
      >
        Delete
      </SubmitButton>
    </form>
  );
}
