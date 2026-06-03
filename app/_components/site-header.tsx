import Link from "next/link";
import { site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="border-b border-black/10 bg-white">
      <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="font-semibold text-[18px] text-[var(--brand-forest-deep)]"
        >
          Washing Wheelies
        </Link>

        <nav className="hidden sm:flex items-center gap-6 text-[15px] text-[var(--brand-forest-deep)]/80">
          <Link href="/#how" className="hover:text-[var(--brand-forest-deep)]">How it works</Link>
          <Link href="/#pricing" className="hover:text-[var(--brand-forest-deep)]">Pricing</Link>
          <Link href="/#areas" className="hover:text-[var(--brand-forest-deep)]">Areas</Link>
          <Link href="/commercial" className="hover:text-[var(--brand-forest-deep)]">For businesses</Link>
        </nav>

        <a
          href={site.phoneHref}
          className="hidden md:inline text-[15px] font-medium text-[var(--brand-forest-deep)]"
        >
          {site.phone}
        </a>
      </div>
    </header>
  );
}
