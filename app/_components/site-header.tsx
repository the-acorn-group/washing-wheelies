import Link from "next/link";
import { site } from "@/lib/site";
import { MobileMenu } from "./mobile-menu";

const NAV_LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#areas", label: "Areas" },
  { href: "/commercial", label: "For businesses" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="relative border-b border-black/10 bg-white">
      <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Washing Wheelies — home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/Washing-Wheelies-Full.svg"
            alt="Washing Wheelies"
            width={91}
            height={48}
            className="h-12 w-auto"
          />
        </Link>

        <nav className="hidden sm:flex items-center gap-6 text-[15px] text-(--brand-forest-deep)/80">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-(--brand-forest-deep)">
              {l.label}
            </Link>
          ))}
        </nav>

        <a
          href={site.phoneHref}
          className="hidden md:inline text-[15px] font-medium text-(--brand-forest-deep)"
        >
          {site.phone}
        </a>

        <MobileMenu
          links={NAV_LINKS}
          phone={site.phone}
          phoneHref={site.phoneHref}
          email={site.email}
          emailHref={site.emailHref}
        />
      </div>
    </header>
  );
}
