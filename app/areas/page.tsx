import Link from "next/link";
import { allTowns, site } from "@/lib/site";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reveal } from "../_components/reveal";

export const metadata = {
  title: "Where we go",
  description:
    "Doorstep wheelie bin cleaning across Berkshire, Hampshire and Surrey. Twenty-one towns covered, follow the council collection round.",
};

export default function AreasIndex() {
  const byCounty = site.counties.map((county) => ({
    county,
    towns: allTowns.filter((t) => t.county === county),
  }));

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
            Coverage
          </p>
          <h1 className="mt-3 text-[2.4rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Where we go
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-2xl">
            We follow council collection rounds across three counties. If
            you&rsquo;re in one of the towns below, we&rsquo;re probably on your
            road already.
          </p>

          <form action="/book" method="get" className="mt-7 max-w-md">
            <label
              htmlFor="postcode"
              className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
            >
              Check your postcode
            </label>
            <div className="flex shadow-sm">
              <input
                id="postcode"
                name="postcode"
                placeholder="e.g. RG4 7AA"
                autoComplete="postal-code"
                spellCheck={false}
                required
                className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
              />
              <button
                type="submit"
                className="rounded-r-md bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
              >
                Check <span aria-hidden>→</span>
              </button>
            </div>
          </form>
        </div>
      </section>


      <section className="border-y border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-10 md:py-12">
          <Reveal>
            <h2 className="text-[1.8rem] md:text-[2.1rem] font-semibold tracking-tight">
              Start from your area page, finish in under a minute
            </h2>
            <p className="mt-3 text-[15px] text-(--brand-forest-deep)/75 max-w-3xl">
              Every town page links directly into postcode checks and booking. If you run a business
              site, jump straight to commercial pricing and quote requests.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-[14px]">
              <Link href="/book" className="rounded-md bg-(--brand-forest-deep) px-4 py-2 text-white hover:bg-black">
                Book a clean
              </Link>
              <Link href="/commercial" className="rounded-md border border-black/20 px-4 py-2 hover:border-(--brand-forest-deep)">
                Commercial service
              </Link>
              <Link href="/contact" className="rounded-md border border-black/20 px-4 py-2 hover:border-(--brand-forest-deep)">
                Contact team
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 grid gap-10 md:grid-cols-3">
          {byCounty.map(({ county, towns }, i) => (
            <Reveal key={county} delay={120 + i * 100}>
              <h2 className="text-[17px] font-semibold text-(--brand-forest-deep)">
                {county}
              </h2>
              <ul className="mt-3 space-y-1.5 text-[16px]">
                {towns.map((t) => (
                  <li key={t.slug}>
                    <Link
                      href={`/areas/${t.slug}`}
                      className="text-(--brand-forest-deep)/80 underline-offset-4 hover:underline hover:text-(--brand-forest-deep)"
                    >
                      {t.name}
                    </Link>
                    {t.postcode ? (
                      <span className="ml-2 text-[13.5px] text-(--brand-forest-deep)/45">
                        {t.postcode}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
