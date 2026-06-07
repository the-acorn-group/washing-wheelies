import Link from "next/link";
import { notFound } from "next/navigation";
import { allTowns, findTownBySlug, site } from "@/lib/site";
import { townPageGraph } from "@/lib/structured-data";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";
import { Reveal } from "../../_components/reveal";
import { JsonLd } from "../../_components/json-ld";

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
    }. £${site.pricing.perBin} per bin, ${site.pricing.cadence}. No contracts.`,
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
      <JsonLd data={townPageGraph(town)} />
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
            {town.county}. Same day as your council collection. £
            {site.pricing.perBin} per bin, {site.pricing.cadence}. No contracts.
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
              One simple plan in {town.name}. £{site.pricing.perBin} per bin,{" "}
              {site.pricing.cadence}. Up to four bins per address.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {site.pricing.tiers.map((tier, i) => (
              <Reveal key={tier.bins} delay={120 + i * 80}>
                <div className="rounded-lg border border-black/10 bg-white p-6">
                  <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                    {tier.bins} bin{tier.bins === 1 ? "" : "s"}
                  </p>
                  <p className="mt-3 text-[2.4rem] font-semibold text-(--brand-forest-deep) leading-none tabular-nums">
                    £{tier.price}
                  </p>
                  <p className="mt-2 text-[13.5px] text-(--brand-forest-deep)/60">
                    {site.pricing.cadence}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>


      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-12 md:py-16 grid gap-8 md:grid-cols-2">
          <Reveal>
            <h2 className="text-[1.9rem] md:text-[2.2rem] font-semibold tracking-tight">
              Why locals in {town.name} book us
            </h2>
            <ul className="mt-4 space-y-2 text-[15px] text-(--brand-forest-deep)/80 list-disc pl-5">
              <li>Collection-day cleaning on your drive with no contracts.</li>
              <li>Closed-loop wash system to avoid dirty runoff.</li>
              <li>Simple per-bin pricing and quick online booking.</li>
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="text-[1.9rem] md:text-[2.2rem] font-semibold tracking-tight">
              Planning your next clean
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-(--brand-forest-deep)/75">
              Start with your postcode, choose your bin mix, and confirm your details in under a
              minute. If you&rsquo;re managing a business site in {town.name}, our commercial team can
              quote larger 660L/1100L bins and multi-site schedules.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-[14px]">
              <Link href="/book" className="rounded-md bg-(--brand-forest-deep) px-4 py-2 text-white hover:bg-black">
                Start booking
              </Link>
              <Link href="/commercial" className="rounded-md border border-black/20 px-4 py-2 hover:border-(--brand-forest-deep)">
                Commercial quotes
              </Link>
              <Link href="/contact" className="rounded-md border border-black/20 px-4 py-2 hover:border-(--brand-forest-deep)">
                Contact us
              </Link>
            </div>
          </Reveal>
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
