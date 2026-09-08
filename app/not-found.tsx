import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";
import { SiteHeader } from "./_components/site-header";
import { SiteFooter } from "./_components/site-footer";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="bg-white text-(--brand-forest-deep) min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-20 md:py-28">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
            404
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-tight font-semibold tracking-tight">
            We couldn&rsquo;t find that page.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
            The link might have moved, or you&rsquo;ve typed something the postman couldn&rsquo;t read.
            Pick a route below or drop your postcode in to start a booking.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 text-[14px]">
            <Link
              href="/"
              className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
            >
              Back to home
            </Link>
            <Link
              href="/book"
              className="inline-flex rounded-md border border-(--brand-forest-deep)/25 px-5 py-3 text-[15px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
            >
              Book a clean
            </Link>
          </div>

          <ul className="mt-10 space-y-2 text-[14px] text-(--brand-forest-deep)/70">
            <li>
              <Link href="/commercial" className="underline hover:text-(--brand-forest-deep)">
                For businesses
              </Link>
            </li>
            <li>
              <Link href="/contact" className="underline hover:text-(--brand-forest-deep)">
                Contact us
              </Link>
            </li>
            <li>
              Call{" "}
              <a href={site.phoneHref} className="underline hover:text-(--brand-forest-deep)">
                {site.phone}
              </a>{" "}
              · {site.hours}
            </li>
          </ul>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
