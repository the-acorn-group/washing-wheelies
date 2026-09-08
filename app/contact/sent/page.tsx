import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";

export const metadata: Metadata = {
  title: "Message sent",
  robots: { index: false, follow: false },
};

export default async function ContactSent({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; name?: string }>;
}) {
  const params = await searchParams;
  const ref = params.ref ?? "MSG-XXXXXX";
  const name = (params.name ?? "").trim();

  return (
    <div className="bg-white text-(--brand-forest-deep) min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-14 md:py-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
            Message sent
          </p>
          <h1 className="mt-3 text-[2rem] md:text-[2.4rem] leading-tight font-semibold tracking-tight">
            {name ? `Thanks, ${name}.` : "Thanks."}
          </h1>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
            We&rsquo;ve got your message and we&rsquo;ll come back to you as soon as we can,
            usually within one business day. Quote ref{" "}
            <span className="font-medium text-(--brand-forest-deep) tabular-nums">{ref}</span>{" "}
            if you call us in the meantime.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 text-[14px]">
            <Link
              href="/"
              className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
            >
              Back to home
            </Link>
            <p className="text-(--brand-forest-deep)/65">
              Or call{" "}
              <a href={site.phoneHref} className="underline">
                {site.phone}
              </a>
              .
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
