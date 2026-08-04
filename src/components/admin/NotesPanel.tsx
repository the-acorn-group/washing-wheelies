import { useState, type FormEvent } from "react";
import { actions } from "astro:actions";
import { ACTIVITY_LABELS, formatDate, inputClass } from "@/lib/admin-ui";
import type { Activity } from "@/lib/crm-types";

// The note form and the history list are one island so a new note appears
// immediately. Under Next this was two components plus revalidatePath; Astro
// has no revalidate, so the action returns the refreshed history and the list
// re-renders from it — still no page reload.
export default function NotesPanel({
  customerId,
  initialActivities,
}: {
  customerId: number;
  initialActivities: Activity[];
}) {
  const [activities, setActivities] = useState(initialActivities);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim()) return;

    setPending(true);
    setError(null);

    const { data, error: actionError } = await actions.admin.addNote({ id: customerId, note });

    setPending(false);
    if (actionError) {
      setError(actionError.message);
      return;
    }
    if (data) {
      setActivities(data.activities);
      setNote("");
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="rounded-md border border-black/10 bg-white p-5">
        <label htmlFor="note" className="font-semibold text-[16px] block">
          Add a note
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          required
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Called about moving to monthly…"
          className={`mt-3 ${inputClass} resize-y`}
        />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2 text-[14px] font-medium hover:border-(--brand-forest-deep) disabled:opacity-60 transition-opacity"
          >
            {pending ? "Adding…" : "Add note"}
          </button>
          {error && <span className="text-[13.5px] text-rose-700">{error}</span>}
        </div>
      </form>

      <div className="rounded-md border border-black/10 bg-white p-5">
        <h2 className="font-semibold text-[16px]">History</h2>
        {activities.length === 0 ? (
          <p className="mt-3 text-[14px] text-(--brand-forest-deep)/60">Nothing here yet.</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {activities.map((a) => (
              <li key={a.id} className="border-l-2 border-black/10 pl-3.5">
                <p className="text-[12.5px] text-(--brand-forest-deep)/55">
                  <span className="font-medium uppercase tracking-wider">
                    {ACTIVITY_LABELS[a.type] ?? a.type}
                  </span>
                  {" · "}
                  {formatDate(a.createdAt)}
                </p>
                {a.summary && <p className="mt-1 text-[14px] font-medium">{a.summary}</p>}
                {a.detail && (
                  <p className="mt-1 text-[13.5px] text-(--brand-forest-deep)/70 whitespace-pre-line">
                    {a.detail}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
