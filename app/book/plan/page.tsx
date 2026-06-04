import Link from "next/link";
import { Progress } from "../_components/progress";
import { site } from "@/lib/site";

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

function parsePrice(p: string) {
  return Number.parseInt(p.replace(/[^\d]/g, ""), 10);
}

function perClean(perBin: number, bins: number) {
  if (bins <= 0) return 0;
  const discount = Math.max(0, bins - 1) * 2;
  return bins * perBin - discount;
}

export default async function BookStep3({
  searchParams,
}: {
  searchParams: Promise<{
    postcode?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    plan?: string;
  }>;
}) {
  const params = await searchParams;
  const postcode = (params.postcode ?? "").trim();
  const counts = {
    general: clampInt(params.general),
    recycling: clampInt(params.recycling),
    garden: clampInt(params.garden),
    food: clampInt(params.food),
  };
  const totalBins = counts.general + counts.recycling + counts.garden + counts.food;
  const selectedPlan = params.plan ?? "quarterly";

  if (totalBins === 0) {
    return (
      <>
        <Progress current={3} />
        <main className="flex-1">
          <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
            <h1 className="text-[1.9rem] font-semibold tracking-tight">
              You haven&rsquo;t picked any bins yet
            </h1>
            <p className="mt-3 text-[16px] text-[var(--brand-forest-deep)]/75">
              Hop back to the previous step and tell us which bins are on your drive.
            </p>
            <Link
              href={{ pathname: "/book/bins", query: { postcode } }}
              className="mt-6 inline-flex rounded-md bg-[var(--brand-forest-deep)] text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
            >
              ← Back to bins
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Progress current={3} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
            Choose how often
          </h1>
          <p className="mt-3 text-[16px] text-[var(--brand-forest-deep)]/75">
            You picked {totalBins} bin{totalBins === 1 ? "" : "s"}. Prices below are per clean —
            multi-bin discount already applied.
          </p>

          <form action="/book/details" method="get" className="mt-7 space-y-3">
            <input type="hidden" name="postcode" value={postcode} />
            <input type="hidden" name="general" value={counts.general} />
            <input type="hidden" name="recycling" value={counts.recycling} />
            <input type="hidden" name="garden" value={counts.garden} />
            <input type="hidden" name="food" value={counts.food} />

            {site.plans.map((p) => {
              const perBin = parsePrice(p.price);
              const total = perClean(perBin, totalBins);
              const slug = p.name.toLowerCase();
              return (
                <label
                  key={p.name}
                  className="block rounded-md border border-black/10 bg-white p-5 cursor-pointer transition-colors hover:border-black/25 has-[:checked]:border-[var(--brand-forest-deep)] has-[:checked]:bg-[var(--brand-cream-soft)] has-[:checked]:ring-1 has-[:checked]:ring-[var(--brand-forest-deep)]"
                >
                  <input
                    type="radio"
                    name="plan"
                    value={slug}
                    defaultChecked={selectedPlan === slug}
                    className="sr-only peer"
                  />
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[16px] text-[var(--brand-forest-deep)]">
                          {p.name}
                        </span>
                        {p.featured && (
                          <span className="text-[11px] font-medium text-[var(--ww-amber-deep)] uppercase tracking-wider">
                            Most popular
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13.5px] text-[var(--brand-forest-deep)]/65">
                        {p.cadence} · {p.hook}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[1.5rem] font-semibold leading-none text-[var(--brand-forest-deep)]">
                        £{total}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--brand-forest-deep)]/55">
                        per clean
                      </p>
                    </div>
                  </div>
                </label>
              );
            })}

            <p className="pt-2 text-[13.5px] text-[var(--brand-forest-deep)]/60">
              Subscriptions are pay-as-you-go on direct debit. Pause or cancel any time, no notice.
            </p>

            <div className="pt-4 flex items-center justify-between gap-3">
              <Link
                href={{
                  pathname: "/book/bins",
                  query: { postcode, ...counts },
                }}
                className="text-[14px] text-[var(--brand-forest-deep)]/65 hover:text-[var(--brand-forest-deep)]"
              >
                ← Back
              </Link>
              <button
                type="submit"
                className="rounded-md bg-[var(--brand-forest-deep)] text-white px-6 py-3 text-[15px] font-medium hover:bg-black"
              >
                Continue <span aria-hidden>→</span>
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
