"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  links: Array<{ href: string; label: string }>;
  phone: string;
  phoneHref: string;
  email: string;
  emailHref: string;
};

export function MobileMenu({ links, phone, phoneHref, email, emailHref }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const bottomDelay = 120 + links.length * 60 + 80;

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        onClick={() => setOpen(true)}
        className="sm:hidden inline-flex size-10 items-center justify-center rounded-md text-(--brand-forest-deep) hover:bg-black/5"
      >
        <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden>
          <path
            d="M3 6h14M3 10h14M3 14h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div
        id="mobile-menu-panel"
        aria-hidden={!open}
        className={`sm:hidden fixed inset-0 z-50 bg-[#006938] text-white flex flex-col transition-opacity duration-300 ease-out ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/Washing-Wheelies-Full.svg"
            alt="Washing Wheelies"
            width={91}
            height={48}
            className="h-12 w-auto [filter:brightness(0)_invert(1)]"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="inline-flex size-10 items-center justify-center rounded-md hover:bg-white/10"
          >
            <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden>
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <nav className="flex-1 px-5 pt-6 pb-4 flex flex-col">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
              className={`py-3 text-[28px] font-semibold tracking-tight transition-all duration-500 ease-out ${
                open ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
              }`}
            >
              {l.label}
              <span aria-hidden className="ml-2 text-white/35">→</span>
            </Link>
          ))}
        </nav>

        <div
          style={{ transitionDelay: open ? `${bottomDelay}ms` : "0ms" }}
          className={`px-5 py-7 border-t border-white/15 space-y-3 text-[15px] transition-all duration-500 ease-out ${
            open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <a href={phoneHref} className="flex items-center gap-3 hover:text-white/80" onClick={() => setOpen(false)}>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden className="shrink-0">
              <path
                d="M4 4.5C4 4.5 4.5 3 6 3h1.5l1.5 4-1.5 1.5c.8 1.7 2.3 3.2 4 4l1.5-1.5 4 1.5V14c0 1.5-1.5 2-1.5 2C8.5 16 4 11.5 4 4.5z"
                fill="currentColor"
              />
            </svg>
            {phone}
          </a>
          <a href={emailHref} className="flex items-center gap-3 hover:text-white/80" onClick={() => setOpen(false)}>
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden className="shrink-0">
              <rect x="2.5" y="4.5" width="15" height="11" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 5l7 5.5L17 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            <span className="truncate">{email}</span>
          </a>
        </div>
      </div>
    </>
  );
}
