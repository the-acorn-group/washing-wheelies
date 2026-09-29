import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { allTowns, site } from "@/lib/site";
import { townPhoto } from "@/lib/town-photos";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reveal } from "../_components/reveal";
import { CountyMark } from "../_components/county-mark";
import { CountyScene } from "../_components/county-scene";

export const metadata: Metadata = {
  title: "Where we go",
  description:
    "Doorstep wheelie bin cleaning across Berkshire, Hampshire and Surrey. Regular 4-weekly rounds around Chertsey, Weybridge and Woking, one-off cleans everywhere else we cover.",
  alternates: { canonical: "/areas" },
};

export default function AreasIndex() {
  const byCounty = site.counties.map((county) => ({
    county,
    towns: allTowns
      .filter((t) => t.county === county)
      .map((town) => ({ ...town, photo: townPhoto(town.slug) })),
  }));

  const monthlyCount = allTowns.filter((t) => t.monthly).length;

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />
      <main>

      {/* Hero */}
      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl">
          <div className="max-w-3xl px-5 py-14 md:py-20">
            <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
              Coverage
            </p>
            <h1 className="mt-3 text-[2.4rem] md:text-[3.2rem] leading-[1.05] font-semibold tracking-tight">
              Where we go
            </h1>
            <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-2xl">
              We follow council collection rounds across three counties. Around {site.monthlyAreaLabel}{" "}
              we come every 4 weeks, from £{site.pricing.monthly.tiers[0].price} for two bins with a
              free food caddy wash; in the other towns below we offer one-off cleans from £
              {site.pricing.oneOff.tiers[0].price}.
            </p>

            <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                  Towns covered
                </dt>
                <dd className="mt-1 text-[1.8rem] font-semibold leading-none tabular-nums">
                  {allTowns.length}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                  Counties
                </dt>
                <dd className="mt-1 text-[1.8rem] font-semibold leading-none tabular-nums">
                  {site.counties.length}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                  On the 4-weekly round
                </dt>
                <dd className="mt-1 text-[1.8rem] font-semibold leading-none tabular-nums">
                  {monthlyCount}
                </dd>
              </div>
            </dl>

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
        </div>
      </section>

      {/* Towns, by county */}
      {byCounty.map(({ county, towns }, countyIndex) => (
        <section
          key={county}
          className={`border-b border-black/10 ${countyIndex % 2 === 1 ? "bg-(--brand-cream-soft)" : ""}`}
        >
          <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
            <Reveal>
              <div className="flex items-center gap-4">
                <CountyMark county={county} />
                <div>
                  <h2 className="text-[1.8rem] md:text-[2.2rem] font-semibold tracking-tight leading-tight">
                    {county}
                  </h2>
                  <p className="mt-1 text-[15px] text-(--brand-forest-deep)/70">
                    {towns.length} {towns.length === 1 ? "town" : "towns"}
                    {towns.some((t) => t.monthly)
                      ? `, ${towns.filter((t) => t.monthly).length} on the 4-weekly round`
                      : ", one-off cleans"}
                  </p>
                </div>
              </div>
            </Reveal>

            <ul className="mt-8 grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {towns.map((town, i) => (
                <li key={town.slug}>
                  <Reveal delay={80 + (i % 4) * 70} className="h-full">
                    <Link
                      href={`/areas/${town.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-black/10 bg-white transition-colors hover:border-(--brand-forest-deep)"
                    >
                      {town.photo ? (
                        <Image
                          src={town.photo.image}
                          alt={`${town.photo.alt}, ${county}`}
                          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw"
                          className="aspect-[3/2] w-full object-cover"
                        />
                      ) : (
                        <CountyScene county={county} aspectClass="aspect-[3/2]" frameClass="" />
                      )}
                      <div className="flex flex-1 flex-col p-4">
                        <p className="text-[17px] font-semibold group-hover:text-(--ww-amber-deep)">
                          {town.name}
                        </p>
                        <p className="mt-1 text-[13.5px] tabular-nums text-(--brand-forest-deep)/50">
                          {town.postcode}
                        </p>
                        <p className="mt-3 text-[12.5px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                          {town.monthly ? "4-weekly round" : "One-off cleans"}
                        </p>
                      </div>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      {/* Collective photo credit; each town page carries its own full credit. */}
      <section>
        <div className="mx-auto max-w-5xl px-5 py-8">
          <p className="text-[12.5px] leading-relaxed text-(--brand-forest-deep)/45">
            Town photographs by contributors to{" "}
            <a
              href="https://www.geograph.org.uk"
              rel="noopener nofollow"
              target="_blank"
              className="underline underline-offset-2"
            >
              Geograph
            </a>{" "}
            and{" "}
            <a
              href="https://commons.wikimedia.org"
              rel="noopener nofollow"
              target="_blank"
              className="underline underline-offset-2"
            >
              Wikimedia Commons
            </a>
            , cropped, mostly under{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/2.0"
              rel="license noopener nofollow"
              target="_blank"
              className="underline underline-offset-2"
            >
              CC BY-SA
            </a>
            . Each town page names its photographer and licence.
          </p>
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}
