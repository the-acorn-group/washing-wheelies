import Link from "next/link";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-[var(--brand-forest-deep)] flex flex-col">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="font-semibold text-[16px] text-[var(--brand-forest-deep)]"
          >
            Washing Wheelies
          </Link>
          <Link
            href="/"
            className="text-[14px] text-[var(--brand-forest-deep)]/65 hover:text-[var(--brand-forest-deep)]"
          >
            ← Home
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <article className="mx-auto max-w-2xl px-5 py-12 md:py-16">{children}</article>
      </main>

      <footer className="border-t border-black/10 bg-[var(--brand-cream-soft)]">
        <div className="mx-auto max-w-2xl px-5 py-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[var(--brand-forest-deep)]/65">
          <Link href="/privacy" className="hover:text-[var(--brand-forest-deep)]">Privacy</Link>
          <Link href="/terms" className="hover:text-[var(--brand-forest-deep)]">Terms</Link>
          <Link href="/cookies" className="hover:text-[var(--brand-forest-deep)]">Cookies</Link>
        </div>
      </footer>
    </div>
  );
}
