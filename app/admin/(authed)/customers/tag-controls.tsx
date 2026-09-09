"use client";

import { useActionState, useTransition } from "react";
import { SubmitButton } from "@/app/_components/submit-button";
import { TAG_COLOR_CLASSES, inputClass, labelClass } from "@/lib/admin-ui";
import { TAG_COLORS, TAG_MAX_LENGTH, type Tag } from "@/lib/crm-types";
import type { SaveState } from "../../actions";
import { createTag, removeTag, saveTag, tagCustomer, untagCustomer } from "./actions";

// Tag editing. The colour picker is a radio group rather than a <select> so
// the choice is visible as colour, which is the whole point of it.

function ColorPicker({ name = "color", defaultValue = "slate" }: { name?: string; defaultValue?: string }) {
  return (
    <fieldset className="flex items-center gap-1.5">
      <legend className="sr-only">Tag colour</legend>
      {TAG_COLORS.map((color) => (
        <label key={color} className="relative">
          <input
            type="radio"
            name={name}
            value={color}
            defaultChecked={color === defaultValue}
            className="peer sr-only"
          />
          <span
            title={color}
            className={`block size-6 rounded-full ring-1 ring-inset peer-checked:ring-2 peer-checked:ring-(--brand-forest-deep) peer-focus-visible:ring-2 ${TAG_COLOR_CLASSES[color]}`}
          />
        </label>
      ))}
    </fieldset>
  );
}

/** The tag strip on a customer's page: current tags, each removable, plus an add row. */
export function CustomerTags({ customerId, tags }: { customerId: number; tags: Tag[] }) {
  const [state, action] = useActionState<SaveState, FormData>(tagCustomer, {});
  const [pending, startTransition] = useTransition();

  return (
    <div>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li key={tag.id}>
              <span
                className={`inline-flex items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1 text-[12px] font-medium ring-1 ring-inset ${TAG_COLOR_CLASSES[tag.color]}`}
              >
                {tag.name}
                <button
                  type="button"
                  disabled={pending}
                  aria-label={`Remove tag ${tag.name}`}
                  onClick={() => startTransition(() => untagCustomer(customerId, tag.id))}
                  className="grid size-4 place-items-center rounded-full text-current/60 hover:bg-black/10 hover:text-current disabled:opacity-50"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form action={action} className={tags.length > 0 ? "mt-3" : ""}>
        <input type="hidden" name="customerId" value={customerId} />
        <div className="flex flex-wrap items-center gap-2">
          <input
            // Remount on save so the box clears once the tag is attached.
            key={state.savedAt ?? 0}
            name="name"
            required
            maxLength={TAG_MAX_LENGTH}
            placeholder="Add a tag…"
            aria-label="Tag name"
            className={`${inputClass} w-auto flex-1 min-w-40 py-1.5 text-[14px]`}
          />
          <ColorPicker />
          <SubmitButton
            pendingLabel="…"
            className="rounded-md border border-(--brand-forest-deep)/30 px-3 py-1.5 text-[13.5px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60"
          >
            Add
          </SubmitButton>
        </div>
        {state.error && <p className="mt-2 text-[13px] text-rose-700">{state.error}</p>}
      </form>
    </div>
  );
}

/** "New tag" on the tag manager. */
export function NewTagForm() {
  const [state, action] = useActionState<SaveState, FormData>(createTag, {});

  return (
    <form action={action} className="rounded-lg border border-black/10 bg-white p-5">
      <h2 className="font-semibold text-[16px]">New tag</h2>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="tag-name" className={labelClass}>
            Name
          </label>
          <input
            key={state.savedAt ?? 0}
            id="tag-name"
            name="name"
            required
            maxLength={TAG_MAX_LENGTH}
            placeholder="e.g. Cash only"
            className={inputClass}
          />
        </div>
        <div className="pb-2.5">
          <ColorPicker />
        </div>
        <SubmitButton
          pendingLabel="Creating…"
          className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60"
        >
          Create tag
        </SubmitButton>
      </div>
      {state.error && <p className="mt-2 text-[13.5px] text-rose-700">{state.error}</p>}
    </form>
  );
}

/** One row of the tag manager: rename, recolour, or delete. */
export function TagRow({ tag }: { tag: Tag }) {
  const [saveState, save] = useActionState<SaveState, FormData>(saveTag, {});
  const [deleteState, remove] = useActionState<SaveState, FormData>(removeTag, {});
  const count = tag.customerCount ?? 0;

  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-black/5 py-3 last:border-0">
      <form action={save} className="flex flex-1 flex-wrap items-center gap-3">
        <input type="hidden" name="id" value={tag.id} />
        <input
          name="name"
          defaultValue={tag.name}
          maxLength={TAG_MAX_LENGTH}
          aria-label={`Name of tag ${tag.name}`}
          className={`${inputClass} w-auto min-w-40 flex-1 py-1.5 text-[14px]`}
        />
        <ColorPicker name="color" defaultValue={tag.color} />
        <SubmitButton
          pendingLabel="…"
          className="rounded-md px-3 py-1.5 text-[13.5px] font-medium text-(--brand-forest-deep)/70 hover:bg-black/5 disabled:opacity-60"
        >
          Save
        </SubmitButton>
        {saveState.savedAt && !saveState.error && (
          <span className="text-[13px] font-medium text-emerald-700">Saved ✓</span>
        )}
        {saveState.error && <span className="text-[13px] text-rose-700">{saveState.error}</span>}
      </form>

      <span className="text-[13px] tabular-nums text-(--brand-forest-deep)/55">
        {count} customer{count === 1 ? "" : "s"}
      </span>

      <form
        action={remove}
        onSubmit={(event) => {
          if (
            !confirm(
              count > 0
                ? `Delete “${tag.name}”? It will be removed from ${count} customer${count === 1 ? "" : "s"}.`
                : `Delete “${tag.name}”?`,
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={tag.id} />
        <SubmitButton
          pendingLabel="…"
          className="rounded-md px-2 py-1 text-[13px] text-(--brand-forest-deep)/45 hover:bg-black/5 hover:text-rose-700 disabled:opacity-50"
        >
          Delete
        </SubmitButton>
        {deleteState.error && (
          <span className="ml-2 text-[13px] text-rose-700">{deleteState.error}</span>
        )}
      </form>
    </li>
  );
}
