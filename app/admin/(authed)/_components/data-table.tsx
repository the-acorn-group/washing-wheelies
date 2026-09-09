import Link from "next/link";

// The list primitive every admin table is built from. A server component, so
// the cell renderers below are plain functions that never cross the client
// boundary and the pages stay zero-JS.
//
// Sorting and paging live in the query string rather than client state, which
// keeps a sorted view linkable, survives a refresh, and lets the database do
// the ordering over the whole set instead of the current page.

export type Column<T> = {
  /** Matches the`sort` query value when the column is sortable. */
  key: string;
  header: string;
  sortable?: boolean;
  align?: "left" | "right";
  /** Applied to the <td>, e.g. whitespace-nowrap or a width hint. */
  className?: string;
  cell: (row: T) => React.ReactNode;
};

export type SortState = {
  by: string;
  dir: "asc" | "desc";
  /** Builds the href that sorts by`key` in`dir`. */
  href: (key: string, dir: "asc" | "desc") => string;
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  sort,
  card,
  empty,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  sort?: SortState;
  /** Phone layout. Tables do not survive a 390px viewport; cards do. */
  card?: (row: T) => React.ReactNode;
  empty: React.ReactNode;
}) {
  if (rows.length === 0) {
    return <EmptyState>{empty}</EmptyState>;
  }

  return (
    <>
      {card && (
        <ul className="mt-5 space-y-3 md:hidden">
          {rows.map((row) => (
            <li
              key={rowKey(row)}
              className="relative rounded-lg border border-black/10 bg-white p-4"
            >
              {card(row)}
            </li>
          ))}
        </ul>
      )}

      <div
        className={`mt-5 overflow-x-auto rounded-lg border border-black/10 bg-white ${
          card ? "hidden md:block" : ""
        }`}
      >
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-black/10 text-left text-[12.5px] uppercase tracking-wider text-(--brand-forest-deep)/55">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 font-medium ${col.align === "right" ? "text-right" : ""}`}
                  // Announces the sorted column to screen readers, which is
                  // otherwise invisible in a header made of links.
                  aria-sort={
                    sort && sort.by === col.key
                      ? sort.dir === "asc"
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                >
                  {col.sortable && sort ? <SortLink column={col} sort={sort} /> : col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-black/5 last:border-0 hover:bg-(--brand-cream-soft)/60"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""} ${col.className ?? ""}`}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SortLink<T>({ column, sort }: { column: Column<T>; sort: SortState }) {
  const active = sort.by === column.key;
  // Clicking the active column flips it; a fresh column starts descending,
  // which is what you want for dates and money and harmless for names.
  const next: "asc" | "desc" = active && sort.dir === "desc" ? "asc" : "desc";

  return (
    <Link
      href={sort.href(column.key, next)}
      scroll={false}
      className={`inline-flex items-center gap-1 hover:text-(--brand-forest-deep) ${
        active ? "text-(--brand-forest-deep)" : ""
      }`}
    >
      {column.header}
      <span aria-hidden className={active ? "opacity-100" : "opacity-0"}>
        {sort.dir === "asc" ? "↑" : "↓"}
      </span>
    </Link>
  );
}

/**
 * Prev/next paging. Deliberately not numbered: the counts here are small, and
 * an offset pager over a list that reorders as work lands is honest about
 * being approximate.
 */
export function Pagination({
  page,
  pageSize,
  total,
  href,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages < 2) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);

  return (
    <nav className="mt-4 flex items-center justify-between gap-3 text-[13.5px]">
      <p className="text-(--brand-forest-deep)/60 tabular-nums">
        {first}–{last} of {total}
      </p>
      <div className="flex items-center gap-2">
        <PageLink href={href(page - 1)} disabled={page <= 1}>
          ← Previous
        </PageLink>
        <PageLink href={href(page + 1)} disabled={page >= pages}>
          Next →
        </PageLink>
      </div>
    </nav>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const className = "rounded-md border px-3 py-1.5 font-medium";
  if (disabled) {
    return (
      <span className={`${className} border-black/10 text-(--brand-forest-deep)/35`}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      scroll={false}
      className={`${className} border-black/15 bg-white text-(--brand-forest-deep)/80 hover:border-black/35`}
    >
      {children}
    </Link>
  );
}

/** The section wrapper the admin's cards all share. */
/**
 * What a list falls back to when it has no rows. A card rather than a line of
 * text, and deliberately the same frame the table had: the skeleton hands over
 * to something the same shape instead of the page collapsing to one sentence
 * the moment a query comes back empty.
 */
export function EmptyState({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mt-5 rounded-lg border border-black/10 bg-white px-6 py-12 text-center text-[15px] text-balance text-(--brand-forest-deep)/65 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * The same idea inside a Panel, which already draws the border. Keeps some of
 * the height the placeholder rows had so a panel that turns out to be empty
 * does not snap shut.
 */
export function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 px-2 py-6 text-center text-[14px] text-balance text-(--brand-forest-deep)/60">
      {children}
    </p>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border border-black/10 bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="font-semibold text-[16px]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
