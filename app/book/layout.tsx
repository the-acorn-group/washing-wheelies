import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";

// The booking flow is transactional, never a landing page.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// The three things people hesitate over on a booking form. Every claim here is
// one the marketing pages already make; don't add one that isn't true elsewhere.
const reassurances = [
  "No card needed today",
  "No contracts, cancel any time",
  "Same day as your collection",
];

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-(--brand-forest-deep) flex flex-col">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between">
          <Link href="/" className="font-semibold text-[16px] text-(--brand-forest-deep)">
            Washing Wheelies
          </Link>
          <Link
            href="/"
            className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
          >
            Cancel
          </Link>
        </div>
      </header>

      {children}

      <footer className="mt-auto border-t border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-5">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[13.5px] text-(--brand-forest-deep)/75">
            {reassurances.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  className="text-(--ww-amber-deep) shrink-0"
                  aria-hidden
                >
                  <path
                    d="M3 8.5l3 3 7-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-(--brand-forest-deep)/55">
            Stuck, or rather just talk it through? Call{" "}
            <a href={site.phoneHref} className="underline hover:text-(--brand-forest-deep)">
              {site.phone}
            </a>
            , {site.hours}.
          </p>
        </div>
      </footer>
    </div>
  );
}
