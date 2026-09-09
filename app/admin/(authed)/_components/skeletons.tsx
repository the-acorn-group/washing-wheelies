// Loading placeholders for the admin.
//
// The rule here is that a skeleton must occupy the same space as the thing it
// stands in for. A table skeleton is built from the real column definitions,
// so it renders the real <thead> and the real column count: when the data
// lands, the header does not move and the rows do not reflow. That is the
// difference between a loading state you stop noticing and one that makes the
// page jump every time you open it.

import { Panel, type Column } from "./data-table";

/** One shimmering placeholder. Sized by the caller; never animated in place. */
export function Bar({
  className = "",
  style,
}: {
  className?: string;
  /** For heights that have to be computed, like the revenue chart's bars. */
  style?: React.CSSProperties;
}) {
  return <div className={`ww-skeleton rounded-md ${className}`} style={style} />;
}

/**
 * An inline placeholder, for a figure or a phrase sitting inside a line of
 * text. A <span>, not <Bar>: these land inside <p> and <span>, where a <div>
 * is invalid nesting and React reports it as a hydration error.
 */
export function InlineBar({ className = "" }: { className?: string }) {
  return <span className={`ww-skeleton inline-block rounded-md align-middle ${className}`} />;
}

export function Card({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-black/10 bg-white p-5 ${className}`}>{children}</div>
  );
}

/** Deterministic per-cell widths: random ones would shift on every re-render. */
const WIDTHS = ["w-40", "w-24", "w-32", "w-20", "w-28", "w-36", "w-16"];

/**
 * The table placeholder. Takes the page's real columns so the header row, the
 * column count and the alignment all match what is about to replace it.
 */
export function TableSkeleton<T>({
  columns,
  rows = 8,
  withCards = true,
}: {
  columns: Column<T>[];
  rows?: number;
  withCards?: boolean;
}) {
  return (
    <>
      {withCards && (
        <ul className="mt-5 space-y-3 md:hidden" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="rounded-lg border border-black/10 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <Bar className="h-5 w-36" />
                <Bar className="h-6 w-20 rounded-full" />
              </div>
              <Bar className="mt-3 h-4 w-48" />
              <Bar className="mt-2 h-4 w-56" />
            </li>
          ))}
        </ul>
      )}

      <div
        className={`mt-5 overflow-hidden rounded-lg border border-black/10 bg-white ${
          withCards ? "hidden md:block" : ""
        }`}
      >
        {/* The real header, not a placeholder for it: it costs nothing to
            render and it is what stops the columns jumping on arrival. */}
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-black/10 text-left text-[12.5px] uppercase tracking-wider text-(--brand-forest-deep)/55">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 font-medium ${col.align === "right" ? "text-right" : ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-hidden>
            {Array.from({ length: rows }).map((_, row) => (
              <tr key={row} className="border-b border-black/5 last:border-0">
                {columns.map((col, i) => (
                  <td key={col.key} className={`px-4 py-3 ${col.className ?? ""}`}>
                    <Bar
                      className={`h-4 ${col.align === "right" ? "ml-auto " : ""}${WIDTHS[(row + i) % WIDTHS.length]}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </>
  );
}

/** The pill row above a table. */
export function FilterTabsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="mt-6 flex flex-wrap gap-1.5" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Bar key={i} className={`h-[34px] ${i === 0 ? "w-16" : "w-24"}`} />
      ))}
    </div>
  );
}

/**
 * A panel whose heading is already known, so only the contents are a
 * placeholder. Every panel in the admin has a fixed title, so this is the only
 * panel placeholder there is: a card that says "Today's round" while its rows
 * load reads as the page arriving, where a grey bar in the same spot reads as
 * the page stalling.
 */
export function PanelLoading({
  title,
  action,
  lines = 4,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  lines?: number;
  className?: string;
}) {
  return (
    <Panel title={title} action={action} className={className}>
      <div aria-hidden>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="mt-3.5 flex items-center gap-3">
            <Bar className="h-4 flex-1" />
            <Bar className="h-4 w-16" />
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </Panel>
  );
}

/** Stacked cards, for the message-style lists that have no table form. */
export function CardListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mt-5 space-y-3" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i}>
          <div className="flex items-start justify-between gap-3">
            <Bar className="h-5 w-40" />
            <Bar className="h-6 w-20 rounded-full" />
          </div>
          <Bar className="mt-3 h-4 w-full max-w-md" />
          <Bar className="mt-2 h-3.5 w-28" />
        </Card>
      ))}
    </div>
  );
}
