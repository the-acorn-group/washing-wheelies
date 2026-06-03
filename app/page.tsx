import Link from "next/link";
import Image from "next/image";
import { site } from "@/lib/site";

function Header() {
  return (
    <header className="border-b border-black/10">
      <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="font-semibold text-[18px] text-[var(--brand-forest-deep)]"
        >
          Washing Wheelies
        </Link>

        <nav className="hidden sm:flex items-center gap-6 text-[15px] text-[var(--brand-forest-deep)]/80">
          <a href="#how" className="hover:text-[var(--brand-forest-deep)]">How it works</a>
          <a href="#pricing" className="hover:text-[var(--brand-forest-deep)]">Pricing</a>
          <a href="#areas" className="hover:text-[var(--brand-forest-deep)]">Areas</a>
          <a href="#faq" className="hover:text-[var(--brand-forest-deep)]">FAQ</a>
        </nav>

        <a
          href={site.phoneHref}
          className="text-[15px] font-medium text-[var(--brand-forest-deep)]"
        >
          {site.phone}
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="border-b border-black/10 bg-[var(--brand-cream-soft)]">
      <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7 px-5 py-14 md:py-20 md:pr-10">
          <p className="flex items-center gap-2 text-[14px] text-[var(--brand-forest-deep)]/70">
            <span className="text-[var(--ww-amber-deep)] tracking-wider">★★★★★</span>
            <span>Doorstep cleaning since {site.established}</span>
          </p>

          <h1 className="mt-4 text-[2.5rem] md:text-[3.6rem] leading-[1.05] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
            Spotless wheelie bins,
            <br />
            <span className="text-[var(--ww-amber-deep)]">cleaned on your drive.</span>
          </h1>
          <p className="mt-5 text-[1.15rem] md:text-[1.25rem] leading-relaxed text-[var(--brand-forest-deep)]/75 max-w-xl">
            We come round on your collection day, hot pressure-wash your bins
            inside and out, and pop them back where we found them. From £10 a bin.
            No contracts.
          </p>

          <form action="/book" method="get" className="mt-8 max-w-md">
            <label htmlFor="postcode" className="block text-[14px] font-medium text-[var(--brand-forest-deep)]/70 mb-2">
              Check your postcode
            </label>
            <div className="flex shadow-sm">
              <input
                id="postcode"
                name="postcode"
                placeholder="e.g. RG4 7AA"
                autoComplete="postal-code"
                spellCheck={false}
                className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-[var(--brand-forest-deep)] bg-white"
              />
              <button
                type="submit"
                className="rounded-r-md bg-[var(--brand-forest-deep)] text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
              >
                Check
              </button>
            </div>
            <p className="mt-2.5 text-[13.5px] text-[var(--brand-forest-deep)]/55">
              Or call us on <a href={site.phoneHref} className="underline">{site.phone}</a> — {site.hours}.
            </p>
          </form>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-[var(--brand-forest-deep)]/80">
            {["No contracts", "From £10 a bin", "Same-day as collection"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  className="text-[var(--ww-amber-deep)] shrink-0"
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
        <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
          How it works
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n}>
              <div className="flex items-center gap-2 text-[var(--brand-forest-deep)]/60 text-[14px] font-medium">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--brand-forest-deep)] text-white text-[13px]">
                  {s.n}
                </span>
                Step {s.n}
              </div>
              <h3 className="mt-3 text-[1.25rem] font-semibold text-[var(--brand-forest-deep)]">
                {s.title}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-[var(--brand-forest-deep)]/75">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="border-b border-black/10 bg-[var(--brand-cream-soft)]">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
          Pricing
        </h2>
        <p className="mt-3 text-[16px] text-[var(--brand-forest-deep)]/70 max-w-xl">
          Per bin, no contracts. Add a second bin and save £2 per clean.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {site.plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-lg border bg-white p-6 ${
                p.featured
                  ? "border-[var(--brand-forest-deep)] ring-1 ring-[var(--brand-forest-deep)]"
                  : "border-black/10"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-[17px] font-semibold text-[var(--brand-forest-deep)]">{p.name}</h3>
                {p.featured && (
                  <span className="text-[12px] font-medium text-[var(--ww-amber-deep)]">
                    Most popular
                  </span>
                )}
              </div>
              <p className="mt-4 text-[2.5rem] font-semibold text-[var(--brand-forest-deep)] leading-none">
                {p.price}
                <span className="ml-1 text-[15px] font-normal text-[var(--brand-forest-deep)]/60">
                  {p.cadence.split("·")[0].trim()}
                </span>
              </p>
              {p.cadence.includes("·") && (
                <p className="mt-1 text-[14px] text-[var(--brand-forest-deep)]/60">
                  {p.cadence.split("·").slice(1).join("·").trim()}
                </p>
              )}
              <ul className="mt-5 space-y-2 text-[15px] text-[var(--brand-forest-deep)]/80">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-[var(--brand-forest-deep)]/40">·</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Areas() {
  return (
    <section id="areas" className="border-b border-black/10">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
          Where we go
        </h2>
        <p className="mt-3 text-[16px] text-[var(--brand-forest-deep)]/70 max-w-xl">
          We follow council collection rounds across three counties. If you&rsquo;re in one of these towns,
          we&rsquo;re probably on your road already.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {(Object.keys(site.towns) as Array<keyof typeof site.towns>).map((county) => (
            <div key={county}>
              <h3 className="text-[17px] font-semibold text-[var(--brand-forest-deep)]">{county}</h3>
              <ul className="mt-3 space-y-1.5 text-[16px] text-[var(--brand-forest-deep)]/80">
                {site.towns[county].map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-8 text-[15px] text-[var(--brand-forest-deep)]/65">
          Not sure if we cover you? <a href="#book" className="underline">Drop us your postcode</a>.
        </p>
      </div>
    </section>
  );
}

function Reviews() {
  return (
    <section className="border-b border-black/10 bg-[var(--brand-cream-soft)]">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
        <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
          What customers say
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {site.reviews.map((r) => (
            <figure key={r.author} className="rounded-lg border border-black/10 bg-white p-5">
              <div className="text-[var(--ww-amber-deep)] text-[15px]">★★★★★</div>
              <blockquote className="mt-2 text-[16px] leading-relaxed text-[var(--brand-forest-deep)]/85">
                &ldquo;{r.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-[14px] text-[var(--brand-forest-deep)]/60">
                {r.author} — {r.area}
              </figcaption>
            </figure>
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
        <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight text-[var(--brand-forest-deep)]">
          Frequently asked
        </h2>
        <div className="mt-6 divide-y divide-black/10 border-y border-black/10 max-w-2xl">
          {site.faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer items-start justify-between gap-4 list-none">
                <span className="text-[17px] font-medium text-[var(--brand-forest-deep)]">{f.q}</span>
                <span className="text-[var(--brand-forest-deep)]/50 group-open:rotate-45 transition-transform shrink-0">
                  +
                </span>
              </summary>
              <p className="mt-3 text-[16px] leading-relaxed text-[var(--brand-forest-deep)]/75">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function BookCta() {
  return (
    <section id="book" className="bg-[var(--brand-forest-deep)] text-white">
      <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
        <div>
          <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
            Book a clean
          </h2>
          <p className="mt-3 text-[16px] text-white/75 max-w-md">
            Pop your postcode in and we&rsquo;ll tell you your collection day and the price for your bins.
            No card needed.
          </p>
        </div>

        <form action="/book" method="get" className="w-full md:w-auto md:min-w-[360px]">
          <div className="flex">
            <input
              name="postcode"
              placeholder="e.g. GU9 7AA"
              autoComplete="postal-code"
              spellCheck={false}
              className="flex-1 rounded-l-md bg-white text-[var(--brand-forest-deep)] px-3.5 py-3 text-[16px] outline-none"
            />
            <button
              type="submit"
              className="rounded-r-md bg-[var(--ww-amber)] text-[var(--brand-forest-deep)] font-medium px-5 py-3 text-[15px] hover:bg-white"
            >
              Check
            </button>
          </div>
          <p className="mt-3 text-[13.5px] text-white/65">
            Or call <a href={site.phoneHref} className="underline">{site.phone}</a>.
          </p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[var(--brand-forest-deep)] text-white/70 border-t border-white/10">
      <div className="mx-auto max-w-5xl px-5 py-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between text-[14px]">
        <p>© {year} Washing Wheelies</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href={site.emailHref} className="hover:text-white">{site.email}</a>
          <a href={site.phoneHref} className="hover:text-white">{site.phone}</a>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/cookies" className="hover:text-white">Cookies</Link>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <div className="bg-white text-[var(--brand-forest-deep)]">
      <Header />
      <Hero />
      <HowItWorks />
      <Pricing />
      <Areas />
      <Reviews />
      <Faq />
      <BookCta />
      <Footer />
    </div>
  );
}
