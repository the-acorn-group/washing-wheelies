import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reveal } from "../_components/reveal";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Washing Wheelies. General enquiries, feedback, press and partnerships.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />
      <main>

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
            Contact
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Drop us a line
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
            For a clean, the fastest route is to{" "}
            <Link href="/book" className="underline">
              start a booking
            </Link>
            . For everything else, this form reaches us directly.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-(--brand-forest-deep)/75">
            <a href={site.phoneHref} className="hover:text-(--brand-forest-deep)">
              {site.phone}
            </a>
            <a href={site.emailHref} className="hover:text-(--brand-forest-deep)">
              {site.email}
            </a>
            <span>{site.hours}</span>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-2xl px-5 py-14 md:py-20">
          <Reveal>
            <ContactForm />
          </Reveal>
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}
