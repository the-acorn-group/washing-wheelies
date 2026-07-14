import Link from "next/link";
import { notFound } from "next/navigation";
import { allTowns, findTownBySlug, site } from "@/lib/site";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";
import { Reveal } from "../../_components/reveal";

export async function generateStaticParams() {
  return allTowns.map((t) => ({ town: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ town: string }>;
}) {
  const { town: slug } = await params;
  const town = findTownBySlug(slug);
  if (!town) return { title: "Area not found" };
  return {
    title: `Wheelie bin cleaning in ${town.name}, ${town.county}`,
    description: `Doorstep wheelie bin cleaning across ${town.name}${
      town.postcode ? ` (${town.postcode})` : ""
    }. ${
      town.monthly
        ? `From £${site.pricing.monthly.tiers[0].price} for 2 bins ${site.pricing.cadence}, free food caddy wash included`
        : `One-off cleans from £${site.pricing.oneOff.tiers[0].price}`
    }. No contracts.`,
  };
}

export default async function TownPage({
  params,
}: {
  params: Promise<{ town: string }>;
}) {
  const { town: slug } = await params;
  const town = findTownBySlug(slug);
  if (!town) notFound();

  const neighbours = allTowns.filter(
    (t) => t.county === town.county && t.slug !== town.slug,
  );

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="flex items-center gap-2 text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
            <Link href="/#areas" className="hover:text-(--brand-forest-deep)">
              Areas
            </Link>
            <span aria-hidden>/</span>
            <span>{town.county}</span>
          </p>
          <h1 className="mt-3 text-[2.4rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Wheelie bin cleaning in {town.name}
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-2xl">
            We hot pressure-wash wheelie bins on the doorstep across {town.name}
            {town.postcode ? ` (${town.postcode})` : ""} and the rest of{" "}
            {town.county}. Same day as your council collection.{" "}
            {town.monthly
              ? `From £${site.pricing.monthly.tiers[0].price} for two bins, ${site.pricing.cadence}, with a ${site.pricing.monthly.perk}`
              : `One-off cleans from £${site.pricing.oneOff.tiers[0].price}, whenever you need us`}
            . No contracts.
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
                placeholder={`e.g. ${town.postcode || "RG4"} 7AA`}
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
            <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/55">
              Or call{" "}
              <a href={site.phoneHref} className="underline">
                {site.phone}
              </a>{" "}
              · {site.hours}
            </p>
          </form>
        </div>
      </section>

      <section id="pricing" className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Pricing
            </h2>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/70 max-w-xl">
              {town.monthly ? (
                <>
                  One simple plan in {town.name}: {site.pricing.cadence}, from two
                  bins up, with a {site.pricing.monthly.perk}. Up to four bins per
                  address.
                </>
              ) : (
                <>
                  One-off cleans in {town.name}, priced per visit with all bins
                  done at the same time — book whenever the bins need it. Up to
                  four bins per address. Our regular every-4-weeks round covers{" "}
                  {site.monthlyAreaLabel} for now.
                </>
              )}
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {(town.monthly ? site.pricing.monthly.tiers : site.pricing.oneOff.tiers).map(
              (tier, i) => (
                <Reveal key={tier.bins} delay={120 + i * 80}>
                  <div className="rounded-lg border border-black/10 bg-white p-6">
                    <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                      {tier.bins} bin{tier.bins === 1 ? "" : "s"}
                    </p>
                    <p className="mt-3 text-[2.4rem] font-semibold text-(--brand-forest-deep) leading-none tabular-nums">
                      £{tier.price}
                    </p>
                    <p className="mt-2 text-[13.5px] text-(--brand-forest-deep)/60">
                      {town.monthly ? site.pricing.cadence : "per visit"}
                    </p>
                  </div>
                </Reveal>
              ),
            )}
          </div>
          {town.monthly && (
            <p className="mt-5 text-[13.5px] text-(--ww-amber-deep) font-medium">
              Every plan includes a {site.pricing.monthly.perk}.
            </p>
          )}
        </div>
      </section>

      {neighbours.length > 0 && (
        <section className="border-b border-black/10 bg-(--brand-cream-soft)">
          <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
            <Reveal>
              <h2 className="text-[1.8rem] md:text-[2.2rem] font-semibold tracking-tight">
                Also serving in {town.county}
              </h2>
              <p className="mt-3 text-[15px] text-(--brand-forest-deep)/70">
                We cover the rest of {town.county} too.
              </p>
            </Reveal>
            <ul className="mt-6 flex flex-wrap gap-2 text-[15px]">
              {neighbours.map((n) => (
                <li key={n.slug}>
                  <Link
                    href={`/areas/${n.slug}`}
                    className="inline-flex rounded-full border border-black/15 bg-white px-4 py-2 hover:border-(--brand-forest-deep)"
                  >
                    {n.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-[#006938] text-white">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Running a business in {town.name}?
            </h2>
            <p className="mt-3 text-[16px] text-white/75 max-w-md">
              Pubs, cafés, schools, offices — scheduled cleaning with EHO-ready paperwork.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <Link
              href="/commercial"
              className="inline-flex rounded-md bg-white text-[#006938] px-5 py-3 text-[15px] font-medium hover:bg-(--brand-cream-soft)"
            >
              See commercial → <span className="sr-only">page</span>
            </Link>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
