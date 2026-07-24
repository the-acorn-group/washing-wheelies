import Link from "next/link";
import Image from "next/image";
import { site } from "@/lib/site";
import { homePageGraph } from "@/lib/structured-data";
import { SiteHeader } from "./_components/site-header";
import { SiteFooter } from "./_components/site-footer";
import { JsonLd } from "./_components/json-ld";
import { Reveal } from "./_components/reveal";
import { BeforeAfter } from "./_components/before-after";

function Hero() {
  return (
    <section className="border-b border-black/10 bg-(--brand-cream-soft)">
      <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7 px-5 py-14 md:py-20 md:pr-10">
          <p className="flex items-center gap-2 text-[14px] text-(--brand-forest-deep)/70">
            <span className="text-(--ww-amber-deep) tracking-wider">★★★★★</span>
            <span>Doorstep cleaning since {site.established}</span>
          </p>

          <h1 className="mt-4 text-[2.5rem] md:text-[3.6rem] leading-[1.05] font-semibold tracking-tight text-(--brand-forest-deep)">
            Spotless wheelie bins,
            <br />
            <span className="text-(--ww-amber-deep)">cleaned on your drive.</span>
          </h1>
          <p className="mt-5 text-[1.15rem] md:text-[1.25rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
            We come round on your collection day, hot pressure-wash your bins
            inside and out, and pop them back where we found them. From £10 for
            two bins every 4 weeks — food caddy washed free — or one-off cleans
            from £10. No contracts.
          </p>

          <form action="/book" method="get" className="mt-8 max-w-md">
            <label htmlFor="postcode" className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2">
              Check your postcode
            </label>
            <div className="flex shadow-sm">
              <input
                id="postcode"
                name="postcode"
                placeholder="e.g. RG4 7AA"
                autoComplete="postal-code"
                spellCheck={false}
                className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
              />
              <button
                type="submit"
                className="rounded-r-md bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
              >
                Check
              </button>
            </div>
            <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/55">
              Or call us on <a href={site.phoneHref} className="underline">{site.phone}</a>, {site.hours}.
            </p>
          </form>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-(--brand-forest-deep)/80">
            {["No contracts", "Free food caddy wash on the round", "Same day as collection"].map((t) => (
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
          <div className="relative aspect-[4/3] md:aspect-[3/4] rounded-2xl overflow-hidden">
            <Image
              src="/hero.jpg"
              alt="A Washing Wheelies operator tilting a wheelie bin onto the cleaning trailer"
              fill
              sizes="(min-width: 768px) 42vw, 100vw"
              priority
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "1",
      title: "Leave your bins out as usual",
      body: "Put them out on your normal collection day. You don't need to be home.",
    },
    {
      n: "2",
      title: "We clean once they're empty",
      body: "We come round after the council lorry. Hot pressure-wash inside and out, then deodorise and sanitise.",
    },
    {
      n: "3",
      title: "Bins back where we found them",
      body: "Lid down, popped back on your drive. All dirty water captured and disposed of properly.",
    },
  ];

  return (
    <section id="how" className="border-b border-black/10">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
            How it works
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
              <h3 className="mt-3 text-[1.25rem] font-semibold text-(--brand-forest-deep)">
                {s.title}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
                {s.body}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Results() {
  return (
    <section className="border-b border-black/10">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-20">
        <Reveal>
          <div>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
              See the difference
            </h2>
            <p className="mt-4 text-[1.05rem] leading-relaxed text-(--brand-forest-deep)/75">
              Hot pressure-wash, sanitised and deodorised — inside and out. Drag
              the slider to see a bin before and after.
            </p>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="mx-auto w-full max-w-sm md:mx-0 md:max-w-none">
            <BeforeAfter
              before="/before-after/before.jpg"
              after="/before-after/after.jpg"
              alt="a household recycling bin"
            />
            <p className="mt-3 text-center text-[13px] text-(--brand-forest-deep)/55">
              Drag to compare
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="border-b border-black/10 bg-(--brand-cream-soft)">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
            Pricing
          </h2>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/70 max-w-xl">
            The regular round covers {site.monthlyAreaLabel} — every 4 weeks, with
            a free food caddy wash on every visit. Everywhere else we come out for
            one-off cleans, all bins done at the same time. No contracts, cancel
            any time.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-4 grid-cols-1 md:grid-cols-2">
          <Reveal delay={120}>
            <div className="h-full rounded-lg border border-black/10 bg-white p-6">
              <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                Regular round · {site.pricing.cadence}
              </p>
              <ul className="mt-4 divide-y divide-black/10">
                {site.pricing.monthly.tiers.map((tier) => (
                  <li key={tier.bins} className="flex items-baseline justify-between py-2.5">
                    <span className="text-[15.5px] text-(--brand-forest-deep)/80">
                      {tier.bins} bins
                    </span>
                    <span className="text-[1.4rem] font-semibold text-(--brand-forest-deep) tabular-nums">
                      £{tier.price}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13.5px] text-(--ww-amber-deep) font-medium">
                Plus a {site.pricing.monthly.perk}.
              </p>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <div className="h-full rounded-lg border border-black/10 bg-white p-6">
              <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
                One-off cleans · per visit
              </p>
              <ul className="mt-4 divide-y divide-black/10">
                {site.pricing.oneOff.tiers.map((tier) => (
                  <li key={tier.bins} className="flex items-baseline justify-between py-2.5">
                    <span className="text-[15.5px] text-(--brand-forest-deep)/80">
                      {tier.bins} bin{tier.bins === 1 ? "" : "s"}
                    </span>
                    <span className="text-[1.4rem] font-semibold text-(--brand-forest-deep) tabular-nums">
                      £{tier.price}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13.5px] text-(--brand-forest-deep)/60">
                All bins cleaned in the same visit.
              </p>
            </div>
          </Reveal>
        </div>

        <p className="mt-5 text-[13.5px] text-(--brand-forest-deep)/55 max-w-xl">
          Up to four bins per address; the regular round starts at two. Got more?{" "}
          <a href={site.phoneHref} className="underline">Give us a call</a> and
          we&rsquo;ll sort a price.
        </p>
      </div>
    </section>
  );
}

function Areas() {
  return (
    <section id="areas" className="border-b border-black/10">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
            Where we go
          </h2>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/70 max-w-xl">
            We follow council collection rounds across three counties. If you&rsquo;re in one of these towns,
            we&rsquo;re probably on your road already.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {(Object.keys(site.towns) as Array<keyof typeof site.towns>).map((county, i) => (
            <Reveal key={county} delay={120 + i * 100}>
              <h3 className="text-[17px] font-semibold text-(--brand-forest-deep)">{county}</h3>
              <ul className="mt-3 space-y-1.5 text-[16px] text-(--brand-forest-deep)/80">
                {site.towns[county].map((t) => (
                  <li key={t}>
                    <Link
                      href={`/areas/${t.toLowerCase().replace(/\s+/g, "-")}`}
                      className="underline-offset-4 hover:underline hover:text-(--brand-forest-deep)"
                    >
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>

        <p className="mt-8 text-[15px] text-(--brand-forest-deep)/65">
          The regular every-4-weeks round runs around {site.monthlyAreaLabel}; in the
          other towns we offer one-off cleans. Not sure if we cover you?{" "}
          <a href="#book" className="underline">Drop us your postcode</a>.
        </p>
      </div>
    </section>
  );
}

function Reviews() {
  return (
    <section className="border-b border-black/10 bg-(--brand-cream-soft)">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
            What customers say
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {site.reviews.map((r, i) => (
            <Reveal key={r.author} delay={120 + i * 80}>
              <figure className="rounded-lg border border-black/10 bg-white p-5">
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
  );
}

function Faq() {
  return (
    <section id="faq" className="border-b border-black/10">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-(--brand-forest-deep)">
            Frequently asked
          </h2>
        </Reveal>
        <Reveal className="mt-6 divide-y divide-black/10 border-y border-black/10" delay={120}>
          {site.faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer items-start justify-between gap-4 list-none">
                <span className="text-[17px] font-medium text-(--brand-forest-deep)">{f.q}</span>
                <span className="text-(--brand-forest-deep)/50 group-open:rotate-45 transition-transform shrink-0">
                  +
                </span>
              </summary>
              <p className="mt-3 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
                {f.a}
              </p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function BookCta() {
  return (
    <section id="book" className="bg-[#006938] text-white">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
        <Reveal>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
            Book a clean
          </h2>
          <p className="mt-3 text-[16px] text-white/75 max-w-md">
            Pop your postcode in and we&rsquo;ll tell you your collection day and the price for your bins.
            No card needed.
          </p>
        </Reveal>

        <Reveal className="w-full md:w-auto md:min-w-[360px]" delay={120}>
        <form action="/book" method="get">
          <div className="flex">
            <input
              name="postcode"
              placeholder="e.g. GU9 7AA"
              autoComplete="postal-code"
              spellCheck={false}
              className="flex-1 rounded-l-md bg-white text-(--brand-forest-deep) px-3.5 py-3 text-[16px] outline-none"
            />
            <button
              type="submit"
              className="rounded-r-md bg-white text-[#006938] font-medium px-5 py-3 text-[15px] hover:bg-(--brand-cream-soft)"
            >
              Check
            </button>
          </div>
          <p className="mt-3 text-[13.5px] text-white/65">
            Or call <a href={site.phoneHref} className="underline">{site.phone}</a>.
          </p>
        </form>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <JsonLd data={homePageGraph()} />
      <SiteHeader />
      <Hero />
      <HowItWorks />
      <Results />
      <Pricing />
      <Areas />
      <Reviews />
      <Faq />
      <BookCta />
      <SiteFooter />
    </div>
  );
}
