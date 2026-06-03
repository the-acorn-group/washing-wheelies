import { site } from "@/lib/site";

export const metadata = { title: "Terms" };

export default function TermsOfService() {
  return (
    <>
      <p className="text-[13px] font-medium uppercase tracking-wider text-[var(--brand-forest-deep)]/55">
        Last updated 3 June 2026
      </p>
      <h1 className="mt-3 text-[2rem] md:text-[2.4rem] font-semibold tracking-tight">
        Terms of service
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-[var(--brand-forest-deep)]/80">
        These terms apply when you book a clean with Washing Wheelies. Please read them before
        you confirm — by submitting a booking you&rsquo;re agreeing to them.
      </p>
      <p className="mt-2 text-[14px] text-[var(--brand-forest-deep)]/65">
        TODO: confirm legal entity name, company number and registered address before launch.
      </p>

      <Section title="About us">
        <p>
          &ldquo;We&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo; and &ldquo;Washing Wheelies&rdquo; refer to
          the doorstep wheelie-bin cleaning business operating in Berkshire, Hampshire and Surrey.
          You can contact us at{" "}
          <a href={site.emailHref} className="underline">{site.email}</a> or {site.phone}.
        </p>
      </Section>

      <Section title="The service">
        <p>
          We collect your bins at the kerbside on or shortly after your council collection day,
          hot pressure-wash them inside and out, deodorise and sanitise them, and put them back
          where we found them. All waste water is captured and disposed of at a licensed facility.
        </p>
        <p>
          We currently serve households and small businesses inside our published coverage area
          (Berkshire, Hampshire and Surrey). Coverage can change — we&rsquo;ll let you know if we&rsquo;re
          no longer able to service your address.
        </p>
      </Section>

      <Section title="Booking and confirmation">
        <p>
          A booking is a request, not a confirmed slot. Once we&rsquo;ve checked your address against
          a council collection round, we&rsquo;ll email to confirm — usually within a few hours.
          A clean is only scheduled once you have that confirmation.
        </p>
        <p>
          We may decline a booking — for example if you&rsquo;re outside our coverage area, if access
          is unsafe, or if a bin can&rsquo;t be cleaned to a usable standard.
        </p>
      </Section>

      <Section title="Pricing and payment">
        <ul>
          <li>Prices on the site are inclusive of VAT for household customers and exclusive of VAT for commercial customers.</li>
          <li>One-off cleans are charged on the day, by contactless card.</li>
          <li>Subscriptions are billed by direct debit, the day after each completed clean.</li>
          <li>Multi-bin discounts are automatic and shown before you confirm.</li>
          <li>We&rsquo;ll give 30 days&rsquo; notice if we change subscription pricing.</li>
        </ul>
        <p className="text-[14px] text-[var(--brand-forest-deep)]/65">
          TODO: align with the actual payment processor (e.g. GoCardless) and confirm VAT treatment before launch.
        </p>
      </Section>

      <Section title="Cancellations and missed cleans">
        <ul>
          <li>You can pause or cancel a subscription at any time, with no notice period and no fee.</li>
          <li>One-off bookings can be cancelled free of charge up to the day before the clean.</li>
          <li>
            If we miss a scheduled clean because of something we did, we&rsquo;ll come back free of
            charge at the next available slot.
          </li>
          <li>
            If we can&rsquo;t clean because the bin was full, blocked, or access was denied,
            we&rsquo;ll text you and rebook for your next scheduled day. We may charge a small
            re-attendance fee for repeated missed visits.
          </li>
        </ul>
      </Section>

      <Section title="Access">
        <p>
          We need safe access to the bin on collection day. Please leave it kerbside or at an access
          point you&rsquo;ve told us about. If your bin is behind a locked gate or in a back garden,
          let us know the access notes when you book.
        </p>
      </Section>

      <Section title="What we&rsquo;re not responsible for">
        <ul>
          <li>Pre-existing damage to your bin (cracks, missing wheels, broken lids).</li>
          <li>Marks left by stickers, paint or other markings that the wash can&rsquo;t remove.</li>
          <li>Bins not put out on the correct council collection day.</li>
          <li>Council collection schedules, missed council collections, or bin replacements.</li>
        </ul>
      </Section>

      <Section title="Our liability">
        <p>
          We don&rsquo;t exclude liability for death or personal injury caused by negligence, fraud, or
          anything else we&rsquo;re not allowed to exclude by law. Subject to that, our liability to
          any one customer is capped at the total fees you&rsquo;ve paid us in the 12 months before
          the event.
        </p>
        <p>
          We&rsquo;re insured for public liability — let us know if you need a copy of the
          certificate.
        </p>
      </Section>

      <Section title="Disputes">
        <p>
          If something&rsquo;s gone wrong, please email{" "}
          <a href={site.emailHref} className="underline">{site.email}</a> and we&rsquo;ll do our best to
          sort it. If we can&rsquo;t reach a resolution, these terms are governed by the law of
          England and Wales and the courts of England and Wales have exclusive jurisdiction.
        </p>
      </Section>

      <Section title="Changes to these terms">
        <p>
          We&rsquo;ll update this page if we change anything substantive, and we&rsquo;ll email
          subscribers in advance for any change that materially affects them.
        </p>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[1.25rem] font-semibold text-[var(--brand-forest-deep)]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-[var(--brand-forest-deep)]/80 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:mt-2">
        {children}
      </div>
    </section>
  );
}
