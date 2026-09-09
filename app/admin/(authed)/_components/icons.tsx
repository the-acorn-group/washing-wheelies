// The admin's icon set. Inline SVG rather than an icon package: there are a
// dozen of them, they ship as markup with no runtime, and `filled` lets one
// glyph serve both the resting and active state of a nav item.

export type IconProps = { filled?: boolean };

const size = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none" } as const;

export function DashboardIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <rect x="3.5" y="3.5" width="7.5" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <rect x="3.5" y="15" width="7.5" height="5.5" rx="2" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <rect x="13.5" y="3.5" width="7" height="5.5" rx="2" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <rect x="13.5" y="12" width="7" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
    </svg>
  );
}

export function CustomersIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <path d="M5 19.5c.8-3.2 3.6-5 7-5s6.2 1.8 7 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ScheduleIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <rect x="3.5" y="5.5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3.5v4M16 3.5v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      {!filled && <circle cx="12" cy="14.5" r="1.6" fill="currentColor" />}
    </svg>
  );
}

export function TasksIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.9" stroke={filled ? "var(--brand-cream-soft)" : "currentColor"} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InboxIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <path
        d="M4.5 6.5A1.5 1.5 0 016 5h12a1.5 1.5 0 011.5 1.5v8.2a1.5 1.5 0 01-1.5 1.5H9.4L5.6 19.3a.6.6 0 01-1.1-.5V6.5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

export function TagsIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <path
        d="M4.5 11.3V5.6a1.1 1.1 0 011.1-1.1h5.7c.3 0 .6.1.8.3l7 7a1.1 1.1 0 010 1.6l-5.6 5.6a1.1 1.1 0 01-1.6 0l-7-7a1.1 1.1 0 01-.4-.7z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={filled ? "currentColor" : "none"}
      />
      <circle cx="8.6" cy="8.6" r="1.5" fill={filled ? "var(--brand-cream-soft)" : "currentColor"} />
    </svg>
  );
}

export function TeamIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <circle cx="9" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.8" fill={filled ? "currentColor" : "none"} />
      <path d="M3.5 19c.7-2.8 3-4.3 5.5-4.3s4.8 1.5 5.5 4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16.5" cy="9.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16.8 14.6c2 .3 3.4 1.6 3.9 3.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function MoreIcon({ filled }: IconProps) {
  return (
    <svg {...size} aria-hidden>
      <circle cx="5.5" cy="12" r="1.8" fill="currentColor" opacity={filled ? 1 : 0.85} />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" opacity={filled ? 1 : 0.85} />
      <circle cx="18.5" cy="12" r="1.8" fill="currentColor" opacity={filled ? 1 : 0.85} />
    </svg>
  );
}

export function LogoutIcon() {
  return (
    <svg {...size} aria-hidden>
      <path d="M14 5H7a1.5 1.5 0 00-1.5 1.5v11A1.5 1.5 0 007 19h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11 12h8.5m0 0l-3-3m3 3l-3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
