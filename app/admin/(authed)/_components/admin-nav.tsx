"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { logout } from "../../actions";
import {
  CustomersIcon,
  DashboardIcon,
  InboxIcon,
  LogoutIcon,
  MoreIcon,
  ScheduleIcon,
  TagsIcon,
  TasksIcon,
  TeamIcon,
  type IconProps,
} from "./icons";

// Navigation for the admin CRM: a grouped sidebar on desktop, the floating
// tab bar on phones. Both read from one NAV_SECTIONS list so a new page only
// has to be added once.

type NavItem = {
  href: string;
  label: string;
  icon: (props: IconProps) => React.ReactNode;
  /** Extra paths this item owns, for highlighting. */
  owns?: string[];
};

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: DashboardIcon }],
  },
  {
    title: "Work",
    items: [
      { href: "/admin/customers", label: "Customers", icon: CustomersIcon },
      { href: "/admin/schedule", label: "Schedule", icon: ScheduleIcon },
      { href: "/admin/tasks", label: "Tasks", icon: TasksIcon },
    ],
  },
  {
    title: "Conversations",
    items: [{ href: "/admin/inbox", label: "Inbox", icon: InboxIcon }],
  },
  {
    title: "Settings",
    items: [
      { href: "/admin/tags", label: "Tags", icon: TagsIcon },
      { href: "/admin/team", label: "Team", icon: TeamIcon },
    ],
  },
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

// The dashboard lives at the root, so it only lights up on an exact match;
// everything else owns its subtree.
function isActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/admin") return pathname === "/admin";
  return (
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`) ||
    (item.owns ?? []).some((path) => pathname.startsWith(path))
  );
}

/**
 * Unread replies, for the badge on the Inbox item. Polled from a tiny route
 * rather than passed down, because the admin layout stays data-free so the
 * shell can paint before the database answers. Re-checked whenever the tab is
 * brought back to the foreground and after every navigation, which is what
 * makes the badge clear as soon as a thread is opened.
 */
function useUnreadCount(pathname: string): number {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch("/api/admin/unread", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setUnread(Number(data.unread) || 0);
      } catch {
        // Offline or mid-deploy: leave the badge as it was.
      }
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname]);

  return unread;
}

function UnreadBadge({ count, className = "" }: { count: number; className?: string }) {
  if (count < 1) return null;
  return (
    <span
      aria-label={`${count} unread`}
      className={`rounded-full bg-(--brand-forest-deep) px-1.5 py-0.5 text-[11px] font-medium leading-none text-white tabular-nums ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

// --- Desktop sidebar --------------------------------------------------------

export function AdminSidebar() {
  const pathname = usePathname();
  const unread = useUnreadCount(pathname);

  return (
    <aside
      data-admin-sidebar
      className="hidden md:flex fixed inset-y-0 left-0 z-30 w-(--admin-sidebar-w) flex-col border-r border-black/10 bg-white/85 backdrop-blur-xl backdrop-saturate-150"
    >
      <div className="flex items-center gap-2 px-4 py-4">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5 font-semibold text-[15px]">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--brand-forest) text-white text-[13px] font-bold tracking-tight">
            WW
          </span>
          <span data-sidebar-label className="truncate">
            Washing Wheelies
            <span className="block text-[11px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/50">
              Admin
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-3">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mt-4 first:mt-0">
            <p
              data-sidebar-label
              className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-(--brand-forest-deep)/40"
            >
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item, pathname);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      data-sidebar-item
                      className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-[14px]  ${
                        active
                          ? "bg-(--brand-forest-deep)/8 font-medium text-(--brand-forest-deep)"
                          : "text-(--brand-forest-deep)/70 hover:bg-black/4 hover:text-(--brand-forest-deep)"
                      }`}
                    >
                      <span className="relative shrink-0">
                        <item.icon filled={active} />
                        {item.href === "/admin/inbox" && (
                          <UnreadBadge count={unread} className="absolute -top-1.5 -right-2" />
                        )}
                      </span>
                      <span data-sidebar-label className="flex-1 truncate">
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-black/10 p-3">
        <form action={logout}>
          <button
            type="submit"
            data-sidebar-item
            title="Log out"
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] text-(--brand-forest-deep)/70 hover:bg-black/4 hover:text-(--brand-forest-deep)"
          >
            <LogoutIcon />
            <span data-sidebar-label>Log out</span>
          </button>
        </form>
        <SidebarToggle />
      </div>
    </aside>
  );
}

// Collapse/expand. The truth is an attribute on <html>, written by the shell's
// blocking script before first paint and by setSidebar() after — never by a
// React render, so the width never flashes wrong on load and toggling costs no
// re-layout of the tree. The button reads that attribute as an external store,
// which is also what keeps hydration honest: the server has no idea which way
// the owner left it, so it renders the expanded snapshot and React swaps in the
// real one immediately after hydrating. The <html> element itself carries
// suppressHydrationWarning (app/layout.tsx) for the same reason: the script has
// already changed the attribute by the time React looks at it.
const sidebarListeners = new Set<() => void>();

function subscribeToSidebar(onChange: () => void) {
  sidebarListeners.add(onChange);
  return () => sidebarListeners.delete(onChange);
}

function isSidebarCollapsed(): boolean {
  return document.documentElement.dataset.sidebar === "collapsed";
}

function setSidebarCollapsed(collapsed: boolean) {
  const value = collapsed ? "collapsed" : "expanded";
  document.documentElement.dataset.sidebar = value;
  try {
    localStorage.setItem("ww-admin-sidebar", value);
  } catch {
    // Private mode or a storage-blocked browser: the toggle still works for
    // this page load, it just will not be remembered.
  }
  for (const listener of sidebarListeners) listener();
}

function SidebarToggle() {
  const collapsed = useSyncExternalStore(
    subscribeToSidebar,
    isSidebarCollapsed,
    // Server snapshot: nothing to read, and expanded is the shell's default.
    () => false,
  );

  return (
    <button
      type="button"
      data-sidebar-item
      aria-pressed={collapsed}
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      onClick={() => setSidebarCollapsed(!collapsed)}
      className="mt-0.5 flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] text-(--brand-forest-deep)/55 hover:bg-black/4 hover:text-(--brand-forest-deep)"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect
          x="3.5"
          y="5"
          width="17"
          height="14"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <path d="M10 5v14" stroke="currentColor" strokeWidth="1.7" />
      </svg>
      <span data-sidebar-label>{collapsed ? "Expand" : "Collapse"}</span>
    </button>
  );
}

// --- Phone tab bar ----------------------------------------------------------

const TAB_ITEMS: NavItem[] = [
  ALL_ITEMS[0],
  { ...ALL_ITEMS[1], owns: ["/admin/customers"] },
  ALL_ITEMS[2],
  ALL_ITEMS[4],
];

/** The pages that did not fit the bar, reachable from the More sheet. */
const MORE_ITEMS: NavItem[] = [ALL_ITEMS[3], ALL_ITEMS[5], ALL_ITEMS[6]];

const tabClass = (active: boolean) =>
  `flex flex-col items-center gap-1 rounded-3xl py-2.5 text-[11px] font-medium select-none [-webkit-touch-callout:none]  ${
    active
      ? "bg-(--brand-forest-deep)/8 text-(--brand-forest-deep)"
      : "text-(--brand-forest-deep)/50"
  }`;

/** Phone-only floating tab bar: frosted-glass pill above the home indicator. */
export function AdminTabBar() {
  const pathname = usePathname();
  const unread = useUnreadCount(pathname);
  const [moreOpen, setMoreOpen] = useState(false);

  // Any navigation closes the sheet, including a browser back gesture that no
  // link of ours handled. Adjusting during render rather than in an effect
  // means the sheet is already gone in the frame the new route paints.
  const [openedAt, setOpenedAt] = useState(pathname);
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setMoreOpen(false);
  }

  const moreActive = MORE_ITEMS.some((item) => isActive(item, pathname));

  return (
    <>
      <div className="md:hidden fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.625rem)] z-20">
        <nav className="grid grid-cols-5 rounded-3xl border border-white/60 bg-white/70 p-1 shadow-lg shadow-black/15 ring-1 ring-black/5 backdrop-blur-xl backdrop-saturate-150">
          {TAB_ITEMS.map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={tabClass(active)}
              >
                <span className="relative">
                  <item.icon filled={active} />
                  {item.href === "/admin/inbox" && (
                    <UnreadBadge count={unread} className="absolute -top-1 -right-2.5" />
                  )}
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
            className={tabClass(moreActive || moreOpen)}
          >
            <MoreIcon filled={moreActive} />
            More
          </button>
        </nav>
      </div>

      {moreOpen && (
        <MoreSheet items={MORE_ITEMS} pathname={pathname} onClose={() => setMoreOpen(false)} />
      )}
    </>
  );
}

function MoreSheet({
  items,
  pathname,
  onClose,
}: {
  items: NavItem[];
  pathname: string;
  onClose: () => void;
}) {
  // Escape closes it, the same as tapping the scrim.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="md:hidden fixed inset-0 z-30">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
      />
      <div className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] overflow-hidden rounded-3xl border border-white/60 bg-white/90 shadow-xl shadow-black/20 ring-1 ring-black/5 backdrop-blur-xl backdrop-saturate-150">
        {items.map((item) => {
          const active = isActive(item, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 border-b border-black/5 px-5 py-3.5 text-[15px] last:border-0 active:bg-black/5 ${
                active ? "font-medium text-(--brand-forest-deep)" : "text-(--brand-forest-deep)/75"
              }`}
            >
              <item.icon filled={active} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
