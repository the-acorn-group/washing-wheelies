import Link from "next/link";
import { findBinDay, findBinDayAddresses } from "@/lib/bin-day";
import { WEEKDAYS } from "@/lib/crm-types";
import { ContinueRow } from "./continue-row";
import { ManualDayForm } from "./manual-day-form";
import { Select } from "./select";
import { chooseAddress, saveWhen } from "../actions";

// The live-lookup panel for supported councils: address chooser, then the
// council's answer with a locked day.
//
// An async server component rendered inside a <Suspense> boundary at the call
// site, so the council round-trip streams in rather than holding up the rest
// of the step.
export async function BinDayPanel({
  token,
  postcode,
  mode,
  district,
  councilUrl,
  address,
  override,
  prevDay,
}: {
  /** Draft this panel was rendered against, so a stale submit is refused. */
  token: string;
  postcode: string;
  mode: string;
  district: string;
  councilUrl: string | null;
  address: string;
  override: boolean;
  prevDay: string;
}) {
  const addresses = await findBinDayAddresses(district, postcode);
  const chosen = addresses?.find((a) => a.id === address);

  let day = "";
  if (chosen) {
    const result = await findBinDay(district, postcode, chosen.id);
    day = result && (WEEKDAYS as readonly string[]).includes(result.day) ? result.day : "";
  }

  const locked = Boolean(day) && !override;

  if (!addresses || addresses.length === 0) {
    return (
      <ManualDayForm
        token={token}
        mode={mode}
        defaultDay={prevDay}
        councilUrl={councilUrl}
        councilName={district}
      />
    );
  }

  return (
    <div className="space-y-3">
      <form action={chooseAddress}>
        <input type="hidden" name="draftToken" value={token} />
        <label
          htmlFor="addrId"
          className="block text-[13px] font-medium text-(--brand-forest-deep)/70 mb-1.5"
        >
          Your address
        </label>
        <div className="flex gap-2">
          <Select id="addrId" name="addrId" required defaultValue={chosen?.id ?? ""}>
            <option value="" disabled>
              Select your address…
            </option>
            {addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
          <button
            type="submit"
            className="rounded-md border border-black/20 px-4 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
          >
            Find
          </button>
        </div>
        {!chosen && (
          <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
            We&rsquo;ll check {district}&rsquo;s live schedule for your address.
          </p>
        )}
      </form>

      {!chosen && (
        <div className="pt-1">
          <Link
            href="/book/bins"
            className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
          >
            ← Back
          </Link>
        </div>
      )}

      {chosen && locked && (
        <>
          <form action={saveWhen}>
            <input type="hidden" name="draftToken" value={token} />
            <input type="hidden" name="when" value={mode} />
            <input type="hidden" name="binDay" value={day} />

            <div className="rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-6 rounded-full bg-(--ww-amber-deep) text-white flex items-center justify-center shrink-0"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16">
                    <path
                      d="M3 8.5 6.5 12 13 4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
                  We found your bin day!
                </p>
              </div>
              <p className="mt-3 text-[1.8rem] leading-none font-semibold tracking-tight text-(--brand-forest-deep)">
                {day}s
              </p>
              <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/70">
                {district} empties the bins at your address every {day}. We come round right after,
                so there&rsquo;s nothing else to do.
              </p>
            </div>

            <ContinueRow />
          </form>

          {/* Its own form so it doesn't submit the day above. */}
          <form action={chooseAddress} className="mt-3">
            <input type="hidden" name="draftToken" value={token} />
            <input type="hidden" name="addrId" value={chosen.id} />
            <input type="hidden" name="addr" value={chosen.label} />
            <input type="hidden" name="override" value="1" />
            <button
              type="submit"
              className="text-[12.5px] underline text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
            >
              This isn&rsquo;t right
            </button>
          </form>
        </>
      )}

      {chosen && !locked && (
        <ManualDayForm
          token={token}
          mode={mode}
          defaultDay={prevDay || day}
          councilUrl={councilUrl}
          councilName={district}
          note={
            day ? (
              <p className="mb-2 text-[12.5px] font-medium text-(--ww-amber-deep)">
                {district} says {day}s. Pick the day that&rsquo;s right below.
              </p>
            ) : (
              <p className="mb-2 text-[12.5px] text-(--brand-forest-deep)/55">
                We couldn&rsquo;t check the schedule just now, so pick the day below.
              </p>
            )
          }
        />
      )}
    </div>
  );
}
