import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { logout } from "../actions";

export default async function AuthedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminSession();

  return (
    <>
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Link href="/admin" className="font-semibold text-[16px]">
            Washing Wheelies
            <span className="ml-2 rounded-sm bg-(--brand-forest-deep) text-white text-[11px] font-medium uppercase tracking-wider px-1.5 py-0.5 align-middle">
              Admin
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
            <Link href="/admin" className="text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)">
              Customers
            </Link>
            <Link
              href="/admin/team"
              className="text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)"
            >
              Team
            </Link>
            <Link href="/" className="text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)">
              View site
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep) underline"
                title={`Signed in as ${session.user.email}`}
              >
                Log out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-5 py-8 md:py-10">{children}</div>
      </main>
    </>
  );
}
