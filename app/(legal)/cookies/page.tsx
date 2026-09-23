import type { Metadata } from "next";
import { LegalSection } from "../../_components/legal-section";
import { site } from "@/lib/site";
import { ResetConsent } from "./reset-consent";

export const metadata: Metadata = {
  title: "Cookies",
  alternates: { canonical: "/cookies" },
};

export default function CookiePolicy() {
  return (
    <>
      <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
        Last updated 23 September 2026
      </p>
      <h1 className="mt-3 text-[2rem] md:text-[2.4rem] font-semibold tracking-tight">
        Cookie policy
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-(--brand-forest-deep)/80">
        Cookies are small files a website saves on your device. They can keep you signed in,
        remember preferences, or help the site understand how it&rsquo;s being used.
      </p>

      <LegalSection title="What we use today">
        <p>
          We use two small first-party values, both essential to features you ask for:
        </p>
        <ul>
          <li>
            <code>ww-cookie-consent</code>: remembers your answer to the cookie banner, so we
            don&rsquo;t keep asking. Stored in your browser&rsquo;s local
            storage. No personal data, kept for one year.
          </li>
          <li>
            <code>ww_booking</code>: only set once you start a booking, so you can pick up where
            you left off if you come back. It holds a random reference and nothing else, the booking
            itself (your postcode, your bins, the day you picked) is kept on our server against that
            reference, not in your browser. A first-party cookie limited to the booking pages, kept
            for 30 days, and cleared when you finish.
          </li>
        </ul>
        <p>
          Both are strictly necessary for the things you&rsquo;re doing on the site, so they
          don&rsquo;t need consent. We don&rsquo;t use tracking, advertising or social-media
          cookies.
        </p>
      </LegalSection>

      <LegalSection title="Analytics">
        <p>
          We use Vercel Web Analytics to see which pages people read and how many bookings and
          enquiries the site brings in. It&rsquo;s cookieless: it doesn&rsquo;t store anything on
          your device, doesn&rsquo;t follow you across other websites, and can&rsquo;t tell who you
          are. Visits are grouped using a short-lived hash of the request that is discarded after
          24 hours.
        </p>
        <p>
          The events we count (for example, &ldquo;booking submitted&rdquo; with the plan, number
          of bins and price) never include your name, email address, phone number or address.
        </p>
      </LegalSection>

      <LegalSection title="Managing your choice">
        <p>
          You can clear your stored choice and see the cookie banner again at any time:
        </p>
        <div className="mt-2">
          <ResetConsent />
        </div>
        <p className="mt-4 text-[14px] text-(--brand-forest-deep)/65">
          You can also block cookies in your browser settings, but doing that for everything
          tends to break a lot of websites.
        </p>
      </LegalSection>

      <LegalSection title="Questions">
        <p>
          Anything else, email{" "}
          <a href={site.emailHref} className="underline">{site.email}</a>.
        </p>
      </LegalSection>
    </>
  );
}
