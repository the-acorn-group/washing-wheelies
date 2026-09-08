import { WEEKDAYS } from "@/lib/crm-types";
import { ContinueRow } from "./continue-row";
import { Select } from "./select";
import { saveWhen } from "../actions";

// Manual weekday picker: the fallback for unsupported councils, failed
// lookups, and "this isn't right" overrides. Submits straight to saveWhen; the
// booking state it used to carry in hidden fields lives in the draft now.
export function ManualDayForm({
  token,
  mode,
  defaultDay,
  councilUrl,
  councilName,
  note,
}: {
  /** Draft this form was rendered against, so a stale submit is refused. */
  token: string;
  mode: string;
  defaultDay: string;
  councilUrl?: string | null;
  councilName?: string;
  note?: React.ReactNode;
}) {
  return (
    <form action={saveWhen}>
      <input type="hidden" name="draftToken" value={token} />
      <input type="hidden" name="when" value={mode} />

      {note}

      <label htmlFor="binDay" className="sr-only">
        Which day are your bins emptied?
      </label>
      <Select id="binDay" name="binDay" required defaultValue={defaultDay || ""}>
        <option value="" disabled>
          Which day are your bins emptied?
        </option>
        {WEEKDAYS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </Select>
      <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
        {councilUrl ? (
          <>
            Not sure?{" "}
            <a
              href={councilUrl}
              target="_blank"
              rel="noopener"
              className="underline text-(--brand-forest-deep)/80 hover:text-(--brand-forest-deep)"
            >
              Look yours up on {councilName || "your council"}&rsquo;s website
            </a>{" "}
            (opens in a new tab). We double-check it against the council&rsquo;s routes anyway.
          </>
        ) : (
          <>
            Not sure? Pick your best guess. We double-check it against the council&rsquo;s routes
            anyway.
          </>
        )}
      </p>
      <ContinueRow />
    </form>
  );
}
