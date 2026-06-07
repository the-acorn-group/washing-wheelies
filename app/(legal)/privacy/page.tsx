import { site } from "@/lib/site";

export const metadata = { title: "Privacy" };

export default function PrivacyPolicy() {
  return (
    <>
      <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
        Last updated 3 June 2026
      </p>
      <h1 className="mt-3 text-[2rem] md:text-[2.4rem] font-semibold tracking-tight">
        Privacy policy
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-(--brand-forest-deep)/80">
        This policy explains what personal information we collect when you book a clean or contact us,
        what we do with it, and the rights you have under UK data protection law.
      </p>

      <Section title="Who we are">
        <p>
          Washing Wheelies is a doorstep wheelie-bin cleaning service operating in Berkshire,
          Hampshire and Surrey. We are the data controller for the personal information described
          here. You can reach us at{" "}
          <a href={site.emailHref} className="underline">
            {site.email}
          </a>{" "}
          or {site.phone}.
        </p>
        <p className="text-[14px] text-(--brand-forest-deep)/65">
          Washing Wheelies trades in the UK. Our full legal entity details and correspondence address are shown on invoices and provided on request.
        </p>
      </Section>

      <Section title="Information we collect">
        <p>When you make a booking or get in touch we collect:</p>
        <ul>
          <li>
            <strong>Booking details:</strong> your name, email address, mobile number, postal address
            and postcode, the bins you&rsquo;d like cleaned, your chosen plan, and any access notes you
            give us.
          </li>
          <li>
            <strong>Waitlist signups:</strong> your email address and postcode if you sign up to be
            notified when we open a route near you.
          </li>
          <li>
            <strong>Communications:</strong> emails, calls or messages you send us, including anything
            you tell us about the service.
          </li>
          <li>
            <strong>Technical information:</strong> basic server logs (IP address, browser, pages
            visited) needed to run and secure the site. We don&rsquo;t use third-party analytics today.
          </li>
        </ul>
      </Section>

      <Section title="How we use it">
        <ul>
          <li>To match your address to a council collection day and confirm your booking.</li>
          <li>To send you booking confirmations, reminders and receipts.</li>
          <li>To carry out the service we&rsquo;ve agreed.</li>
          <li>To respond to questions and complaints.</li>
          <li>To keep records for tax and accounting (HMRC requires us to hold these for six years).</li>
        </ul>
      </Section>

      <Section title="Our legal basis">
        <p>
          We rely on <strong>performance of a contract</strong> to process your booking, and{" "}
          <strong>legitimate interests</strong> to run and improve the service and keep our records
          secure. Where we send marketing emails we rely on your <strong>consent</strong>, which you
          can withdraw at any time.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>
          We don&rsquo;t sell your information. We share it only with the providers we use to run the
          service:
        </p>
        <ul>
          <li>
            <strong>Resend:</strong> sends our booking and notification emails. Resend processes
            email addresses and message content. Some of their infrastructure is in the US, covered
            by the UK&rsquo;s international data transfer mechanisms.
          </li>
          <li>
            <strong>Vercel:</strong> hosts this website. Server logs and request data pass through
            their infrastructure.
          </li>
          <li>
            <strong>HMRC and our accountants:</strong> when we&rsquo;re legally required to.
          </li>
        </ul>
        <p className="text-[14px] text-(--brand-forest-deep)/65">
          We only share payment-related data with processors we actively use. If we add a new processor, we will update this page before it goes live.
        </p>
      </Section>

      <Section title="How long we keep it">
        <ul>
          <li><strong>Booking records:</strong> six years after the last clean, for tax and accounting.</li>
          <li><strong>Waitlist signups:</strong> until we&rsquo;ve told you about coverage, or you ask us to remove you.</li>
          <li><strong>Communications:</strong> up to two years from your last message.</li>
          <li><strong>Server logs:</strong> typically 30 days.</li>
        </ul>
      </Section>

      <Section title="Your rights">
        <p>Under UK GDPR you have the right to:</p>
        <ul>
          <li>Ask what data we hold about you and get a copy.</li>
          <li>Correct anything that&rsquo;s wrong.</li>
          <li>Ask us to delete it (subject to records we have to keep by law).</li>
          <li>Object to or restrict how we use it.</li>
          <li>Receive it in a portable format.</li>
          <li>Withdraw consent at any time, where consent is the basis we&rsquo;re using.</li>
        </ul>
        <p>
          To exercise any of these, email{" "}
          <a href={site.emailHref} className="underline">
            {site.email}
          </a>
          . If you&rsquo;re not happy with how we&rsquo;ve handled your request, you can complain to
          the Information Commissioner&rsquo;s Office at{" "}
          <a
            href="https://ico.org.uk"
            target="_blank"
            rel="noreferrer noopener"
            className="underline"
          >
            ico.org.uk
          </a>
          .
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          See our <a href="/cookies" className="underline">cookie policy</a> for details. In short:
          we only use essential cookies today, and we&rsquo;ll ask before turning on anything else.
        </p>
      </Section>

      <Section title="Children">
        <p>
          This service isn&rsquo;t aimed at children. We don&rsquo;t knowingly collect data from anyone
          under 16. If you think we have, let us know and we&rsquo;ll delete it.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          We&rsquo;ll update this page if we change anything substantive. If you have an active
          subscription with us we&rsquo;ll email to let you know. The date at the top tells you when
          we last changed it.
        </p>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[1.25rem] font-semibold text-(--brand-forest-deep)">{title}</h2>
      <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-(--brand-forest-deep)/80 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:mt-2">
        {children}
      </div>
    </section>
  );
}
