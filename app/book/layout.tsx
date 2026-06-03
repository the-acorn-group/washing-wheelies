import Link from "next/link";

export default function BookingLayout({ children }: { children: React.ReactNode }) {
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
            Cancel
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
