import { Suspense } from "react";
import Link from "next/link";
import {
  CUSTOMER_STATUSES,
  PLAN_LABELS,
  binsToSummary,
  countCustomers,
  countCustomersByStatus,
  crmConfigured,
  listCustomers,
  type CustomerSort,
  type CustomerStatus,
} from "@/lib/crm";
import { listTags } from "@/lib/tags";
import { STATUS_LABELS, buildHref, formatDate, money } from "@/lib/admin-ui";
import { requireAdminSession } from "@/lib/auth";
import { StatusSelect } from "../_components/status-select";
import { DataTable, Pagination } from "../_components/data-table";
import { FilterTab, NotConfigured } from "../_components/page-header";
import { FilterTabsSkeleton, TableSkeleton } from "../_components/skeletons";
import { CUSTOMER_COLUMNS, Labels } from "./columns";
import { CustomersHeader } from "./chrome";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const SORTS: CustomerSort[] = ["updated", "created", "name", "postcode", "status", "value"];

type Query = {
  status: CustomerStatus | "";
  search: string;
  tagId: number;
  sort: CustomerSort;
  dir: "asc" | "desc";
  page: number;
};

function parseQuery(params: Record<string, string | undefined>): Query {
  return {
    status: (CUSTOMER_STATUSES as readonly string[]).includes(params.status ?? "")
      ? (params.status as CustomerStatus)
      : "",
    search: (params.q ?? "").trim(),
    tagId: Number.parseInt(params.tag ?? "", 10) || 0,
    sort: (SORTS as string[]).includes(params.sort ?? "")
      ? (params.sort as CustomerSort)
      : "updated",
    dir: params.dir === "asc" ? "asc" : "desc",
    page: Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1),
  };
}

// Every filter link keeps the others; changing a filter resets to page 1.
function hrefs(query: Query) {
  const base = {
    status: query.status,
    q: query.search,
    tag: query.tagId || "",
    sort: query.sort,
    dir: query.dir,
    page: query.page,
  };
  return {
    filter: (overrides: Record<string, string | number | undefined>) =>
      buildHref("/admin/customers", base, { page: 1, ...overrides }),
    page: (next: number) => buildHref("/admin/customers", base, { page: next }),
  };
}

// The page itself awaits nothing but the search params, so the title and the
// search box render in the first flush. The session is verified inside each
// streamed section instead: the proxy has already checked the cookie, and no
// row is fetched before requireAdminSession() has passed. Each section is its
// own boundary, so a slow tag count cannot hold up the table.
export default async function AdminCustomers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = parseQuery(await searchParams);
  const configured = crmConfigured();

  return (
    <>
      <CustomersHeader search={query.search} status={query.status} tagId={query.tagId} />

      {!configured ? (
        <NotConfigured>
          Create a Postgres database at{" "}
          <a href="https://neon.com" className="underline" target="_blank" rel="noreferrer">
            neon.com
          </a>
          , then set <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and
          redeploy. New bookings, enquiries and messages will start appearing here automatically.
        </NotConfigured>
      ) : (
        <>
          <Suspense fallback={<FilterTabsSkeleton count={CUSTOMER_STATUSES.length + 1} />}>
            <Filters query={query} />
          </Suspense>

          <Suspense fallback={<TableSkeleton columns={CUSTOMER_COLUMNS} />}>
            <Rows query={query} />
          </Suspense>
        </>
      )}
    </>
  );
}

async function Filters({ query }: { query: Query }) {
  await requireAdminSession();
  const [counts, tags] = await Promise.all([countCustomersByStatus(), listTags()]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const href = hrefs(query).filter;

  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-1.5 text-[13.5px]">
        <FilterTab href={href({ status: "" })} active={query.status === ""}>
          All <span className="opacity-70">({total})</span>
        </FilterTab>
        {CUSTOMER_STATUSES.map((s) => (
          <FilterTab key={s} href={href({ status: s })} active={query.status === s}>
            {STATUS_LABELS[s]} <span className="opacity-70">({counts[s] ?? 0})</span>
          </FilterTab>
        ))}
      </nav>

      {tags.length > 0 && (
        <nav className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[13px]">
          <span className="text-(--brand-forest-deep)/45">Tags</span>
          {tags.map((tag) => (
            <FilterTab
              key={tag.id}
              href={href({ tag: query.tagId === tag.id ? "" : tag.id })}
              active={query.tagId === tag.id}
            >
              {tag.name} <span className="opacity-70">({tag.customerCount ?? 0})</span>
            </FilterTab>
          ))}
        </nav>
      )}
    </>
  );
}

async function Rows({ query }: { query: Query }) {
  await requireAdminSession();
  const filter = {
    status: query.status,
    search: query.search,
    tagId: query.tagId || undefined,
    sort: query.sort,
    dir: query.dir,
  };
  const [customers, total] = await Promise.all([
    listCustomers({ ...filter, limit: PAGE_SIZE, offset: (query.page - 1) * PAGE_SIZE }),
    countCustomers(filter),
  ]);
  const href = hrefs(query);

  return (
    <>
      <DataTable
        rows={customers}
        columns={CUSTOMER_COLUMNS}
        rowKey={(c) => c.id}
        sort={{
          by: query.sort,
          dir: query.dir,
          href: (key, nextDir) => href.filter({ sort: key, dir: nextDir, page: query.page }),
        }}
        empty={
          query.search || query.status || query.tagId
            ? "No customers match that filter."
            : "No customers yet. New bookings, enquiries and waitlist signups will appear here."
        }
        card={(c) => (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {/* Stretched link: the whole card is the tap target. */}
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="font-medium break-words after:absolute after:inset-0"
                >
                  {c.businessName || c.name || c.email || `#${c.id}`}
                </Link>
                {c.businessName && c.name && (
                  <span className="block text-[13px] text-(--brand-forest-deep)/60">{c.name}</span>
                )}
              </div>
              {/* Above the stretched link so the select stays tappable. */}
              <div className="relative z-10">
                <StatusSelect id={c.id} status={c.status} />
              </div>
            </div>
            <Labels customer={c} />
            <div className="mt-2.5 space-y-0.5 text-[13.5px] text-(--brand-forest-deep)/75">
              {c.email && <p className="break-all">{c.email}</p>}
              {c.phone && <p className="tabular-nums">{c.phone}</p>}
              <p>
                {[
                  c.postcode,
                  binsToSummary(c.bins) !== "-" ? binsToSummary(c.bins) : "",
                  c.totalPerClean > 0
                    ? `${money(c.totalPerClean)}/clean · ${PLAN_LABELS[c.plan]}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "-"}
              </p>
            </div>
            <p className="mt-2 text-[12.5px] text-(--brand-forest-deep)/50">
              Updated {formatDate(c.updatedAt)}
            </p>
          </>
        )}
      />

      <Pagination page={query.page} pageSize={PAGE_SIZE} total={total} href={href.page} />
    </>
  );
}
