import { site } from "@/lib/site";
import { ResetConsent } from "./reset-consent";

export const metadata = { title: "Cookies" };

export default function CookiePolicy() {
  return (
    <>
      <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
        Last updated 3 June 2026
      </p>
      <h1 className="mt-3 text-[2rem] md:text-[2.4rem] font-semibold tracking-tight">
        Cookie policy
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-(--brand-forest-deep)/80">
        Cookies are small files a website saves on your device. They can keep you signed in,
        remember preferences, or help the site understand how it&rsquo;s being used.
      </p>

      <Section title="What we use today">
        <p>
          We use two small first-party values, both essential to features you ask for:
        </p>
        <ul>
          <li>
            <code>ww-cookie-consent</code>: remembers whether you accepted analytics or chose
            essentials only, so we don&rsquo;t keep asking. Stored in your browser&rsquo;s local
            storage. No personal data, kept for one year.
          </li>
          <li>
            <code>ww_booking_draft</code>: only set once you start a booking, so you can pick up
            where you left off if you come back. It holds the booking step you reached and the
            postcode you entered — nothing more. A first-party cookie limited to the booking pages,
            kept for seven days, and cleared when you finish.
          </li>
        </ul>
        <p>
          Both are strictly necessary for the things you&rsquo;re doing on the site, so they
          don&rsquo;t need consent. We don&rsquo;t run third-party analytics at the moment, and we
          don&rsquo;t use tracking, advertising or social-media cookies.
        </p>
      </Section>

      <Section title="What we might add">
        <p>
          If we add analytics later (for example, a privacy-friendly tool to see which pages people
          read most), we&rsquo;ll only turn it on for visitors who&rsquo;ve accepted analytics
          cookies. The banner makes it easy to change your mind.
        </p>
      </Section>

      <Section title="Managing your choice">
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
      </Section>

      <Section title="Questions">
        <p>
          Anything else, email{" "}
          <a href={site.emailHref} className="underline">{site.email}</a>.
        </p>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[1.25rem] font-semibold text-(--brand-forest-deep)">{title}</h2>
      <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-(--brand-forest-deep)/80 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:mt-2 [&_code]:bg-(--brand-cream-soft) [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[14px]">
        {children}
      </div>
    </section>
  );
}
