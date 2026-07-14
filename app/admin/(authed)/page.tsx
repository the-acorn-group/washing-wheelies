import Link from "next/link";
import {
  CUSTOMER_STATUSES,
  PLAN_LABELS,
  binsToSummary,
  countCustomersByStatus,
  crmConfigured,
  listCustomers,
  type CustomerStatus,
} from "@/lib/crm";
import { STATUS_LABELS, formatDate } from "@/lib/admin-ui";
import { requireAdminSession } from "@/lib/auth";
import { StatusSelect } from "./_components/status-select";

export const dynamic = "force-dynamic";

export default async function AdminCustomers({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireAdminSession();
  const params = await searchParams;
  const status = (CUSTOMER_STATUSES as readonly string[]).includes(params.status ?? "")
    ? (params.status as CustomerStatus)
    : "";
  const search = (params.q ?? "").trim();

  const configured = crmConfigured();
  const [customers, counts] = configured
    ? await Promise.all([listCustomers({ status, search }), countCustomersByStatus()])
    : [[], {} as Record<string, number>];
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const filterHref = (forStatus: string) => {
    const qs = new URLSearchParams();
    if (forStatus) qs.set("status", forStatus);
    if (search) qs.set("q", search);
    const str = qs.toString();
    return str ? `/admin?${str}` : "/admin";
  };

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">Customers</h1>
        <form action="/admin" method="get" className="flex w-full sm:w-auto items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search name, email, postcode…"
            className="min-w-0 flex-1 sm:flex-none sm:w-64 rounded-md border border-black/20 px-3.5 py-2 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
          />
          <button
            type="submit"
            className="rounded-md bg-(--brand-forest-deep) text-white px-4 py-2 text-[14px] font-medium hover:bg-black"
          >
            Search
          </button>
        </form>
      </div>

      {!configured ? (
        <div className="mt-6 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5 text-[14.5px] text-(--brand-forest-deep)/85 max-w-2xl">
          <p className="font-medium text-(--brand-forest-deep)">
            The CRM database isn&rsquo;t connected yet.
          </p>
          <p className="mt-2">
            Create a free database at{" "}
            <a href="https://turso.tech" className="underline" target="_blank" rel="noreferrer">
              turso.tech
            </a>
            , then set <code className="font-mono text-[13px]">TURSO_DATABASE_URL</code> and{" "}
            <code className="font-mono text-[13px]">TURSO_AUTH_TOKEN</code> in Vercel and redeploy.
            New bookings, enquiries and messages will start appearing here automatically.
          </p>
        </div>
      ) : (
        <>
          <nav className="mt-6 flex flex-wrap gap-1.5 text-[13.5px]">
            <FilterTab href={filterHref("")} active={status === ""}>
              All <span className="opacity-70">({total})</span>
            </FilterTab>
            {CUSTOMER_STATUSES.map((s) => (
              <FilterTab key={s} href={filterHref(s)} active={status === s}>
                {STATUS_LABELS[s]} <span className="opacity-70">({counts[s] ?? 0})</span>
              </FilterTab>
            ))}
          </nav>

          {customers.length === 0 ? (
            <p className="mt-10 text-[15px] text-(--brand-forest-deep)/65">
              {search || status
                ? "No customers match that filter."
                : "No customers yet. New bookings, enquiries and waitlist signups will appear here."}
            </p>
          ) : (
            <>
            {/* Phones: stacked cards. */}
            <ul className="mt-5 space-y-3 md:hidden">
              {customers.map((c) => (
                <li
                  key={c.id}
                  className="relative rounded-md border border-black/10 bg-white p-4 transition-transform duration-150 active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {/* Stretched link: the whole card is the tap target. */}
                      <Link
                        href={`/admin/customers/${c.id}`}
                        transitionTypes={["nav-forward"]}
                        className="font-medium break-words after:absolute after:inset-0"
                      >
                        {c.businessName || c.name || c.email || `#${c.id}`}
                      </Link>
                      {c.businessName && c.name && (
                        <span className="block text-[13px] text-(--brand-forest-deep)/60">
                          {c.name}
                        </span>
                      )}
                      {c.kind === "commercial" && (
                        <span className="mt-0.5 inline-block rounded-sm bg-black/5 px-1.5 py-0.5 text-[11px] uppercase tracking-wider text-(--brand-forest-deep)/60">
                          Commercial
                        </span>
                      )}
                    </div>
                    {/* Above the stretched link so the select stays tappable. */}
                    <div className="relative z-10">
                      <StatusSelect id={c.id} status={c.status} />
                    </div>
                  </div>
                  <div className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/75 space-y-0.5">
                    {c.email && <p className="break-all">{c.email}</p>}
                    {c.phone && <p className="tabular-nums">{c.phone}</p>}
                    <p>
                      {[
                        c.postcode,
                        binsToSummary(c.bins) !== "—" ? binsToSummary(c.bins) : "",
                        c.totalPerClean > 0
                          ? `£${c.totalPerClean}/clean · ${PLAN_LABELS[c.plan]}`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                  </div>
                  <p className="mt-2 text-[12.5px] text-(--brand-forest-deep)/50">
                    Updated {formatDate(c.updatedAt)}
                  </p>
                </li>
              ))}
            </ul>

            {/* Tablets and up: the full table. */}
            <div className="mt-5 hidden md:block overflow-x-auto rounded-md border border-black/10 bg-white">
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="border-b border-black/10 text-left text-[12.5px] uppercase tracking-wider text-(--brand-forest-deep)/55">
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Postcode</th>
                    <th className="px-4 py-3 font-medium">Bins</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-black/5 last:border-0 hover:bg-(--brand-cream-soft)/60"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          transitionTypes={["nav-forward"]}
                          className="font-medium hover:underline"
                        >
                          {c.businessName || c.name || c.email || `#${c.id}`}
                        </Link>
                        {c.businessName && c.name && (
                          <span className="block text-[13px] text-(--brand-forest-deep)/60">
                            {c.name}
                          </span>
                        )}
                        {c.kind === "commercial" && (
                          <span className="mt-0.5 inline-block rounded-sm bg-black/5 px-1.5 py-0.5 text-[11px] uppercase tracking-wider text-(--brand-forest-deep)/60">
                            Commercial
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-(--brand-forest-deep)/75">
                        {c.email && <span className="block">{c.email}</span>}
                        {c.phone && <span className="block tabular-nums">{c.phone}</span>}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{c.postcode || "—"}</td>
                      <td className="px-4 py-3 text-(--brand-forest-deep)/75">
                        {binsToSummary(c.bins)}
                        {c.totalPerClean > 0 && (
                          <span className="block text-[13px] text-(--brand-forest-deep)/60 tabular-nums">
                            £{c.totalPerClean}/clean · {PLAN_LABELS[c.plan]}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusSelect id={c.id} status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-(--brand-forest-deep)/60 whitespace-nowrap">
                        {formatDate(c.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </>
      )}
    </>
  );
}

function FilterTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`rounded-md px-3 py-1.5 border ${
        active
          ? "bg-(--brand-forest-deep) text-white border-(--brand-forest-deep)"
          : "bg-white border-black/15 text-(--brand-forest-deep)/75 hover:border-black/35"
      }`}
    >
      {children}
    </Link>
  );
}
