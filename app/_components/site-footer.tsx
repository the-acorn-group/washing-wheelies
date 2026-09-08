import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#006938] text-white/70 border-t border-white/10">
      <div className="mx-auto max-w-5xl px-5 py-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between text-[14px]">
        <p>
          © {year} Washing Wheelies
          <span className="text-white/50">
            {" · "}Website by{" "}
            <a
              href="https://reignite.digital"
              target="_blank"
              rel="noopener"
              className="underline hover:text-white"
            >
              reignite.digital
            </a>
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href={site.emailHref} className="hover:text-white">{site.email}</a>
          <a href={site.phoneHref} className="hover:text-white">{site.phone}</a>
          <Link href="/commercial" className="hover:text-white">For businesses</Link>
          <Link href="/contact" className="hover:text-white">Contact</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/cookies" className="hover:text-white">Cookies</Link>
        </div>
      </div>
    </footer>
  );
}
