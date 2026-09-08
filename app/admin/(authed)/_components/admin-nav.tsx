"use client";

import { TransitionLink } from "./page-transition";
import { usePathname } from "next/navigation";
import { logout } from "../../actions";

// Customers owns everything except /admin/team, so a plain prefix match on
// "/admin" would light both tabs up at once.
function isActive(href: string, pathname: string): boolean {
  if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/customers");
  return pathname.startsWith(href);
}

const NAV_ITEMS = [
  { href: "/admin", label: "Customers", icon: CustomersIcon },
  { href: "/admin/team", label: "Team", icon: TeamIcon },
] as const;

/** Desktop header links (the header is hidden on phones, the tab bar takes over). */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-5 text-[14px]">
      {NAV_ITEMS.map((item) => (
        <TransitionLink
          key={item.href}
          href={item.href}
          kind="nav-tab"
          className={
            isActive(item.href, pathname)
              ? "font-medium text-(--brand-forest-deep) underline underline-offset-8 decoration-2 decoration-(--brand-forest-deep)/40"
              : "text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)"
          }
        >
          {item.label}
        </TransitionLink>
      ))}
      <form action={logout}>
        <button
          type="submit"
          className="text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep) underline"
        >
          Log out
        </button>
      </form>
    </nav>
  );
}

/** Phone-only floating tab bar: frosted-glass pill above the home indicator. */
export function AdminTabBar() {
  const pathname = usePathname();

  // Press feedback (active:scale) plus no text selection or long-press link
  // callout, the tab bar is app chrome, not page content.
  const itemClass = (active: boolean) =>
    `flex flex-col items-center gap-1 rounded-3xl py-2.5 text-[11px] font-medium select-none [-webkit-touch-callout:none] transition-[color,background-color,transform,opacity] duration-150 active:scale-90 active:opacity-70 ${
      active
        ? "bg-(--brand-forest-deep)/8 text-(--brand-forest-deep)"
        : "text-(--brand-forest-deep)/50"
    }`;

  return (
    <div className="md:hidden fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.625rem)] z-20">
      <nav className="grid grid-cols-3 rounded-3xl border border-white/60 bg-white/70 p-1 shadow-lg shadow-black/15 ring-1 ring-black/5 backdrop-blur-xl backdrop-saturate-150">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <TransitionLink
              key={item.href}
              href={item.href}
              kind="nav-tab"
              className={itemClass(active)}
            >
              <item.icon filled={active} />
              {item.label}
            </TransitionLink>
          );
        })}
        <form action={logout} className="contents">
          <button type="submit" className={itemClass(false)}>
            <LogoutIcon />
            Log out
          </button>
        </form>
      </nav>
    </div>
  );
}

function CustomersIcon({ filled }: { filled?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle
        cx="12"
        cy="8"
        r="3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        fill={filled ? "currentColor" : "none"}
      />
      <path
        d="M5 19.5c.8-3.2 3.6-5 7-5s6.2 1.8 7 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TeamIcon({ filled }: { filled?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle
        cx="9"
        cy="8.5"
        r="3"
        stroke="currentColor"
        strokeWidth="1.8"
        fill={filled ? "currentColor" : "none"}
      />
      <path
        d="M3.5 19c.7-2.8 3-4.3 5.5-4.3s4.8 1.5 5.5 4.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="16.5" cy="9.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M16.8 14.6c2 .3 3.4 1.6 3.9 3.9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 5H7a1.5 1.5 0 00-1.5 1.5v11A1.5 1.5 0 007 19h7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M11 12h8.5m0 0l-3-3m3 3l-3 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
