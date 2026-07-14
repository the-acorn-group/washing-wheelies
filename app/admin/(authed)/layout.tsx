import Link from "next/link";
import { AdminNav, AdminTabBar } from "./_components/admin-nav";
import { PageTransition } from "./_components/page-transition";
import { BadgeSync } from "./_components/badge-sync";

// No session await here — the proxy already does the optimistic cookie check
// and every page/action verifies for real via requireAdminSession(). Keeping
// the layout data-free lets the app shell and loading skeletons stream
// instantly at PWA launch instead of blanking until the database answers.
export default function AuthedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Desktop-only sticky glass header; phones navigate with the tab bar. */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-black/10 bg-white/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between gap-4">
          <Link href="/admin" className="font-semibold text-[16px]">
            Washing Wheelies
            <span className="ml-2 rounded-sm bg-(--brand-forest-deep) text-white text-[11px] font-medium uppercase tracking-wider px-1.5 py-0.5 align-middle">
              Admin
            </span>
          </Link>
          <AdminNav />
        </div>
      </header>
      <main className="flex-1">
        {/* The padded container lives inside the transition wrapper so push/pop
            snapshots are full-bleed screens — with it outside, pages slide as
            inset panels and the old page stays visible in the gutters. */}
        <PageTransition>
          {/* Phones: top inset clears the status bar (no header there), bottom
              padding clears the floating tab bar. */}
          <div className="mx-auto max-w-5xl px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-28 md:py-10">
            {children}
          </div>
        </PageTransition>
      </main>
      <AdminTabBar />
      <BadgeSync />
    </>
  );
}
