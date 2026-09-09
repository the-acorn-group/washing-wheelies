import Link from "next/link";
import { Bar, InlineBar, PanelLoading } from "./_components/skeletons";
import { STATUS_LABELS } from "@/lib/admin-ui";
import { Panel } from "./_components/data-table";

// The dashboard's static bones, shared with loading.tsx. Every panel here has
// a fixed heading, so the loading state can be the real layout with only the
// figures missing — the page arrives rather than flashing grey and resolving.

/** Shown until the session lands and Greeting can add the name. */
export const GREETING = "Good to see you";

export function FullScheduleLink() {
  return (
    <Link
      href="/admin/schedule"
      className="text-[13.5px] text-(--brand-forest-deep)/60 hover:text-(--brand-forest-deep) hover:underline"
    >
      Full schedule →
    </Link>
  );
}

export function TodaysRoundLoading() {
  return <PanelLoading title="Today's round" action={<FullScheduleLink />} lines={4} />;
}

export function NeedsYouLoading() {
  return <PanelLoading title="Needs you" lines={3} />;
}

export function LatestLoading() {
  return <PanelLoading title="Latest" lines={5} />;
}

/** Matches Revenue's geometry: the real title, a 160px plot, the summary line. */
export function RevenuePlaceholder() {
  return (
    <Panel title="Completed cleans">
      <div className="mt-4 flex h-40 items-end gap-2" aria-hidden>
        {[45, 70, 55, 85, 65, 95].map((height, i) => (
          <Bar key={i} className="flex-1 rounded-b-none" style={{ height: `${height}%` }} />
        ))}
      </div>
      <div className="border-t border-black/10" />
      <Bar className="mt-3 h-3.5 w-56" />
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// KPI tiles
//
// A tile is a fixed label and a fixed destination with one figure in it, so
// only the figure has any reason to wait. The card, its heading and its link
// are rendered up front and each number streams into the slot underneath —
// which is why the list of tiles lives here, where page.tsx and loading.tsx
// both read it and cannot drift apart.

export const STAT_TILES = [
  { key: "dueToday", label: "Due today", href: "/admin/schedule" },
  { key: "thisWeek", label: "This week", href: "/admin/schedule" },
  { key: "owed", label: "Owed", href: "/admin/schedule?scope=unpaid" },
  { key: "roundValue", label: "Round value", href: "/admin/customers?status=active" },
] as const;

export type StatKey = (typeof STAT_TILES)[number]["key"];

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

/** The static shell. `children` is the figure and its hint. */
export function StatTile({
  label,
  href,
  children,
}: {
  label: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-black/10 bg-white p-4  hover:border-black/25"
    >
      <p className="text-[12.5px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/50">
        {label}
      </p>
      {children}
    </Link>
  );
}

/** The streamed half: the figure, and the one line of context under it. */
export function StatValue({
  value,
  hint,
  tone = "plain",
}: {
  value: string;
  hint?: string;
  tone?: "plain" | "warn";
}) {
  return (
    <>
      <p className="mt-1.5 text-[1.75rem] leading-none font-semibold tabular-nums">{value}</p>
      {hint && (
        <p
          className={`mt-1.5 text-[12.5px] ${
            tone === "warn" ? "font-medium text-(--ww-amber-deep)" : "text-(--brand-forest-deep)/55"
          }`}
        >
          {hint}
        </p>
      )}
    </>
  );
}

/** Occupies exactly the two lines StatValue will, so nothing moves. */
export function StatValuePlaceholder() {
  return (
    <>
      <p className="mt-1.5 text-[1.75rem] leading-none">
        <InlineBar className="h-[1.75rem] w-16" />
      </p>
      <p className="mt-1.5 text-[12.5px]">
        <InlineBar className="h-[12.5px] w-24" />
      </p>
    </>
  );
}

export function StatTilesLoading() {
  return (
    <StatGrid>
      {STAT_TILES.map(({ key, label, href }) => (
        <StatTile key={key} label={label} href={href}>
          <StatValuePlaceholder />
        </StatTile>
      ))}
    </StatGrid>
  );
}

// ---------------------------------------------------------------------------
// Pipeline
//
// Same idea one level down: six fixed labels, each linking to its filtered
// customer list, with a count on the right. The rows are static and only the
// counts stream, so the panel is navigable before the query lands.

export const PIPELINE_STATUSES = [
  "lead",
  "waitlist",
  "pending",
  "active",
  "paused",
  "cancelled",
] as const;

export function PipelineRow({
  status,
  children,
}: {
  status: (typeof PIPELINE_STATUSES)[number];
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={`/admin/customers?status=${status}`}
        className="-mx-2 flex items-baseline justify-between gap-3 rounded-md px-2 py-1 hover:bg-black/4"
      >
        <span className="text-(--brand-forest-deep)/70">{STATUS_LABELS[status]}</span>
        <span className="font-medium tabular-nums">{children}</span>
      </Link>
    </li>
  );
}

export function PipelineList({ children }: { children: React.ReactNode }) {
  return <ul className="mt-3 space-y-1.5 text-[14px]">{children}</ul>;
}

/** The count placeholder: a span, because it sits inside one. */
export function CountPlaceholder() {
  return <InlineBar className="h-3.5 w-6" />;
}

export function PipelineLoading() {
  return (
    <Panel title="Pipeline">
      <PipelineList>
        {PIPELINE_STATUSES.map((status) => (
          <PipelineRow key={status} status={status}>
            <CountPlaceholder />
          </PipelineRow>
        ))}
      </PipelineList>
    </Panel>
  );
}
