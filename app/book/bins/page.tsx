import Link from "next/link";
import { redirect } from "next/navigation";
import { Progress } from "../_components/progress";
import { SaveProgress } from "../_components/booking-draft";
import { BinStepper } from "../_components/bin-stepper";
import { checkCoverage } from "@/lib/postcode";

const BIN_TYPES = [
  {
    name: "general",
    label: "General waste",
    hint: "Black or grey lid, weekly or fortnightly",
    swatch: "#1f2520",
    default: 1,
  },
  {
    name: "recycling",
    label: "Recycling",
    hint: "Blue or green lid, mixed paper and plastic",
    swatch: "#2a5a8a",
    default: 1,
  },
  {
    name: "garden",
    label: "Garden waste",
    hint: "Brown or green lid, seasonal collection",
    swatch: "#3f6b2f",
    default: 0,
  },
  {
    name: "food",
    label: "Food waste",
    hint: "Small kerbside caddy, weekly",
    swatch: "#7a4a2a",
    default: 0,
  },
] as const;

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

export default async function BookStep2({
  searchParams,
}: {
  searchParams: Promise<{
    postcode?: string;
    plan?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    min?: string;
  }>;
}) {
  const params = await searchParams;
  const rawPostcode = (params.postcode ?? "").trim();
  let plan: "monthly" | "one-off" = params.plan === "one-off" ? "one-off" : "monthly";

  // Bounce back to step 1 if the postcode isn't (or no longer) in coverage,
  // and downgrade to a one-off outside the regular round's area.
  if (rawPostcode) {
    const coverage = await checkCoverage(rawPostcode);
    if (coverage && coverage.kind !== "covered") {
      const qs = new URLSearchParams({ postcode: rawPostcode });
      redirect(`/book?${qs.toString()}`);
    }
    if (coverage && coverage.kind === "covered" && !coverage.monthly) {
      plan = "one-off";
    }
  }

  const postcode = rawPostcode;

  const initial = {
    general: clampInt(params.general) || BIN_TYPES[0].default,
    recycling: clampInt(params.recycling) || BIN_TYPES[1].default,
    garden: clampInt(params.garden) || BIN_TYPES[2].default,
    food: clampInt(params.food) || BIN_TYPES[3].default,
  };

  return (
    <>
      <SaveProgress label="Your bins" signal={JSON.stringify(params)} />
      <Progress current={2} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
            Which bins do you have?
          </h1>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
            Tick what&rsquo;s on your drive. Most households go with one general and one recycling.
            You can change this before you confirm.
          </p>

          {params.min && plan === "monthly" && (
            <p className="mt-4 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 px-4 py-3 text-[14.5px] text-(--brand-forest-deep)">
              The regular round starts at two bins (your food caddy is washed
              free, so it doesn&rsquo;t count towards the two). Add another bin, or
              go back and pick a one-off clean instead.
            </p>
          )}

          <form action="/book/when" method="get" className="mt-7 space-y-3">
            <input type="hidden" name="postcode" value={postcode} />
            <input type="hidden" name="plan" value={plan} />

            {BIN_TYPES.map((b) => (
              <BinStepper
                key={b.name}
                name={b.name}
                label={b.label}
                hint={b.hint}
                swatch={b.swatch}
                defaultValue={initial[b.name as keyof typeof initial]}
              />
            ))}

            <p className="pt-2 text-[13.5px] text-(--brand-forest-deep)/60">
              {plan === "one-off"
                ? "One-off cleans are £10 for one bin, £15 for two, £25 for three or £30 for four — all done at the same time, no commitment."
                : "The regular round is £10 for two bins, £15 for three or £20 for four, every 4 weeks — minimum two bins, and we wash your food caddy free."}{" "}
              Up to four bins per address. Got more, or a 1100L
              Eurobin? <a href="/commercial" className="underline">Tell us about your site</a>{" "}
              and we&rsquo;ll price it directly.
            </p>

            <div className="flex items-center justify-between gap-3 md:pt-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
              <Link
                href={{ pathname: "/book", query: { postcode } }}
                className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
              >
                ← Back
              </Link>
              <button
                type="submit"
                className="rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black"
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
