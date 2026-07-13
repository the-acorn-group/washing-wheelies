import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { AdminNav, AdminTabBar } from "./_components/admin-nav";

export default async function AuthedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminSession();

  return (
    <>
      {/* Sticky glass header; safe-area padding keeps it clear of the iPhone
          status bar in the installed app (viewport-fit=cover). */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-white/80 backdrop-blur-xl backdrop-saturate-150 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto max-w-5xl px-5 py-4 flex items-center justify-between gap-4">
          <Link href="/admin" className="font-semibold text-[16px]">
            Washing Wheelies
            <span className="ml-2 rounded-sm bg-(--brand-forest-deep) text-white text-[11px] font-medium uppercase tracking-wider px-1.5 py-0.5 align-middle">
              Admin
            </span>
          </Link>
          <AdminNav userEmail={session.user.email} />
        </div>
      </header>
      <main className="flex-1">
        {/* Extra bottom padding on phones keeps content clear of the floating tab bar. */}
        <div className="mx-auto max-w-5xl px-5 py-8 pb-28 md:py-10">{children}</div>
      </main>
      <AdminTabBar />
    </>
  );
}
