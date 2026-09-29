import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allTowns, findTownBySlug, site } from "@/lib/site";
import { townPhoto } from "@/lib/town-photos";
import { townPageGraph } from "@/lib/structured-data";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";
import { JsonLd } from "../../_components/json-ld";
import { Reveal } from "../../_components/reveal";
import { CountyScene } from "../../_components/county-scene";
import { CountyMark } from "../../_components/county-mark";
import { PhotoCredit } from "../../_components/photo-credit";

type Params = { town: string };

// One statically rendered page per town, built at deploy time.
export function generateStaticParams(): Params[] {
  return allTowns.map((town) => ({ town: town.slug }));
}

function describe(town: NonNullable<ReturnType<typeof findTownBySlug>>): string {
  return `Doorstep wheelie bin cleaning across ${town.name}${
    town.postcode ? ` (${town.postcode})` : ""
  }. ${
    town.monthly
      ? `From £${site.pricing.monthly.tiers[0].price} for 2 bins ${site.pricing.cadence}, free food caddy wash included`
      : `One-off cleans from £${site.pricing.oneOff.tiers[0].price}`
  }. No contracts.`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const town = findTownBySlug((await params).town);
  if (!town) return {};
  return {
    title: `Wheelie bin cleaning in ${town.name}, ${town.county}`,
    description: describe(town),
    alternates: { canonical: `/areas/${town.slug}` },
  };
}

// Icon-led "what you actually get" strip. Paths are 24x24 stroke glyphs, drawn
// inline rather than pulled from an icon package: four of them, no dependency.
const included = [
  {
    title: "Hot pressure-wash",
    body: "Inside, outside and under the lid, hot enough to shift what's baked on.",
    paths: ["M12 3.4c3 3.4 4.6 6 4.6 8.4a4.6 4.6 0 1 1-9.2 0c0-2.4 1.6-5 4.6-8.4Z"],
  },
  {
    title: "Sanitised and deodorised",
    body: "Treated after the wash, so the bin comes back smelling of nothing at all.",
    paths: [
      "M12 3.2 5.4 6v5.4c0 4 2.8 7.3 6.6 8.2 3.8-.9 6.6-4.2 6.6-8.2V6L12 3.2Z",
      "m9.2 11.8 2 2 3.6-3.9",
    ],
  },
  {
    title: "Every drop captured",
    body: "Biodegradable detergent and closed-loop water recovery. Nothing hits your drive.",
    paths: [
      "M20 4.6c0 8.1-5.1 12-11.2 12H5.2c0-7 5-12 11.1-12H20Z",
      "M5 20c2.1-4.3 5.2-7.5 9.2-9.6",
    ],
  },
  {
    title: "Bins put back",
    body: "Lids down, returned to where you left them. You don't need to be home.",
    paths: ["M4.2 11 12 4.2 19.8 11v8a1 1 0 0 1-1 1H15v-5.6H9V20H5.2a1 1 0 0 1-1-1v-8Z"],
  },
];

export default async function TownPage({ params }: { params: Promise<Params> }) {
  const town = findTownBySlug((await params).town);
  if (!town) notFound();

  const neighbours = allTowns.filter((t) => t.county === town.county && t.slug !== town.slug);
  const tiers = town.monthly ? site.pricing.monthly.tiers : site.pricing.oneOff.tiers;
  const fromPrice = tiers[0].price;

  // Every town has a photo today; the county illustration is the fallback so a
  // town added to site.towns before its photo lands still renders a hero.
  const photo = townPhoto(town.slug);

  const heroPoints = [
    "No contracts",
    town.monthly ? "Free food caddy wash" : "All bins done in one visit",
    "Same day as collection",
  ];

  const steps = [
    {
      n: "1",
      title: "Leave your bins out",
      body: `Put them out on your usual ${town.name} collection day. No need to be home, no gate codes, no fuss.`,
    },
    {
      n: "2",
      title: "We follow the lorry",
      body: "Once the council has emptied them we hot pressure-wash inside and out, then sanitise and deodorise.",
    },
    {
      n: "3",
      title: "Back on the drive",
      body: "Lids down, bins where you left them, and all the dirty water leaves with us.",
    },
  ];

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <JsonLd data={townPageGraph(town)} />
      <SiteHeader />
      <main>

      {/* Hero */}
      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7 px-5 py-14 md:py-20 md:pr-10">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55"
            >
              <Link href="/areas" className="hover:text-(--brand-forest-deep)">
                Areas
              </Link>
              <span aria-hidden>/</span>
              <span>{town.county}</span>
            </nav>

            <h1 className="mt-3 text-[2.4rem] md:text-[3.2rem] leading-[1.05] font-semibold tracking-tight">
              Wheelie bin cleaning in <span className="text-(--ww-amber-deep)">{town.name}</span>
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-(--brand-forest-deep) px-3.5 py-1.5 text-[13px] font-medium text-white">
                {town.monthly ? `Regular round · ${site.pricing.cadence}` : "One-off cleans"}
              </span>
              <span className="inline-flex items-center rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-[13px] font-medium text-(--brand-forest-deep)/75">
                From £{fromPrice}
              </span>
              {town.postcode && (
                <span className="inline-flex items-center rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-[13px] font-medium tabular-nums text-(--brand-forest-deep)/75">
                  {town.postcode}
                </span>
              )}
            </div>

            <p className="mt-5 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-2xl">
              We hot pressure-wash wheelie bins on the doorstep across {town.name}
              {town.postcode ? ` (${town.postcode})` : ""} and the rest of {town.county}. Same day as
              your council collection.{" "}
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

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-(--brand-forest-deep)/80">
              {heroPoints.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    className="text-(--ww-amber-deep) shrink-0"
                    aria-hidden
                  >
                    <path
                      d="M3 8.5l3 3 7-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-5 px-5 pb-12 md:py-12 md:pl-0 md:pr-5">
            {photo ? (
              <figure>
                <div className="overflow-hidden rounded-2xl border border-black/10">
                  <Image
                    src={photo.image}
                    alt={`${photo.alt}, ${town.county}`}
                    sizes="(min-width: 768px) 42vw, 100vw"
                    priority
                    className="aspect-[3/2] w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-[13px] text-(--brand-forest-deep)/60">{photo.alt}</span>
                  <PhotoCredit photo={photo} />
                </figcaption>
              </figure>
            ) : (
              <CountyScene county={town.county} aspectClass="aspect-[3/2]" />
            )}
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              What a clean in {town.name} includes
            </h2>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/70 max-w-xl">
              Every visit is the same job, whether it&rsquo;s your first or your fiftieth.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {included.map((item, i) => (
              <Reveal key={item.title} delay={120 + i * 80} className="h-full">
                <div className="h-full rounded-lg border border-black/10 bg-(--brand-cream-soft)/60 p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-white text-(--ww-amber-deep) ring-1 ring-black/5">
                    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
                      {item.paths.map((d) => (
                        <path
                          key={d}
                          d={d}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ))}
                    </svg>
                  </span>
                  <h3 className="mt-4 text-[1.05rem] font-semibold">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-(--brand-forest-deep)/75">
                    {item.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              How it works in {town.name}
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={120 + i * 100}>
                <div className="flex items-center gap-2 text-(--brand-forest-deep)/60 text-[14px] font-medium">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-(--brand-forest-deep) text-white text-[13px]">
                    {s.n}
                  </span>
                  Step {s.n}
                </div>
                <h3 className="mt-3 text-[1.25rem] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
                  {s.body}
                </p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={200}>
            <div className="mt-10 rounded-lg border border-black/10 bg-white p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[16px] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
                Not sure when your bins go out? Start a booking and we&rsquo;ll look up your{" "}
                {town.name} collection day from the council before you commit to anything.
              </p>
              <Link
                href="/book"
                className="shrink-0 inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
              >
                Find my collection day
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">Pricing</h2>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/70 max-w-xl">
              {town.monthly ? (
                <>
                  One simple plan in {town.name}: {site.pricing.cadence}, from two bins up, with a{" "}
                  {site.pricing.monthly.perk}. Up to four bins per address.
                </>
              ) : (
                <>
                  One-off cleans in {town.name}, priced per visit with all bins done at the same
                  time, book whenever the bins need it. Up to four bins per address. Our regular
                  every-4-weeks round covers {site.monthlyAreaLabel} for now.
                </>
              )}
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((tier, i) => (
              <Reveal key={tier.bins} delay={120 + i * 80} className="h-full">
                <div className="h-full rounded-lg border border-black/10 bg-white p-6">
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
            ))}
          </div>
          {town.monthly && (
            <p className="mt-5 text-[13.5px] text-(--ww-amber-deep) font-medium">
              Every plan includes a {site.pricing.monthly.perk}.
            </p>
          )}
        </div>
      </section>

      {/* Reviews */}
      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              What customers say
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {site.reviews.map((r, i) => (
              <Reveal key={r.author} delay={120 + i * 80} className="h-full">
                <figure className="h-full rounded-lg border border-black/10 bg-white p-5">
                  <div className="text-(--ww-amber-deep) text-[15px]">★★★★★</div>
                  <blockquote className="mt-2 text-[16px] leading-relaxed text-(--brand-forest-deep)/85">
                    &ldquo;{r.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-3 text-[14px] text-(--brand-forest-deep)/60">
                    {r.author} · via {r.source}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Neighbouring towns */}
      {neighbours.length > 0 && (
        <section className="border-b border-black/10">
          <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
            <Reveal>
              <div className="flex items-center gap-4">
                <CountyMark county={town.county} />
                <div>
                  <h2 className="text-[1.8rem] md:text-[2.2rem] font-semibold tracking-tight leading-tight">
                    Also serving in {town.county}
                  </h2>
                  <p className="mt-1 text-[15px] text-(--brand-forest-deep)/70">
                    {neighbours.length} more {neighbours.length === 1 ? "town" : "towns"} on the same
                    round.
                  </p>
                </div>
              </div>
            </Reveal>
            <ul className="mt-6 flex flex-wrap gap-2 text-[15px]">
              {neighbours.map((n) => (
                <li key={n.slug}>
                  <Link
                    href={`/areas/${n.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 transition-colors hover:border-(--brand-forest-deep) hover:bg-(--brand-cream-soft)"
                  >
                    {n.name}
                    {n.postcode && (
                      <span className="text-[13px] tabular-nums text-(--brand-forest-deep)/45">
                        {n.postcode}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Commercial CTA */}
      <section className="bg-[#006938] text-white">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Running a business in {town.name}?
            </h2>
            <p className="mt-3 text-[16px] text-white/75 max-w-md">
              Pubs, cafés, schools, offices, scheduled cleaning with EHO-ready paperwork.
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

      </main>
      <SiteFooter />
    </div>
  );
}
