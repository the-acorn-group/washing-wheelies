import Link from "next/link";
// The customer table's shape, in its own module so page.tsx and loading.tsx
// both build from it: the skeleton renders these exact headers, so the columns
// do not jump when the rows arrive.

import { StatusSelect } from "../_components/status-select";
import { TagChip } from "../_components/tag-chip";
import type { Column } from "../_components/data-table";
import { PLAN_LABELS, binsToSummary, type Customer } from "@/lib/crm";
import { formatDate, money } from "@/lib/admin-ui";

function NameCell({ customer }: { customer: Customer }) {
  return (
    <>
      <Link href={`/admin/customers/${customer.id}`} className="font-medium hover:underline">
        {customer.businessName || customer.name || customer.email || `#${customer.id}`}
      </Link>
      {customer.businessName && customer.name && (
        <span className="block text-[13px] text-(--brand-forest-deep)/60">{customer.name}</span>
      )}
      <Labels customer={customer} />
    </>
  );
}

export function Labels({ customer }: { customer: Customer }) {
  if (customer.kind !== "commercial" && customer.tags.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {customer.kind === "commercial" && (
        <span className="rounded-sm bg-black/5 px-1.5 py-0.5 text-[11px] uppercase tracking-wider text-(--brand-forest-deep)/60">
          Commercial
        </span>
      )}
      {customer.tags.map((tag) => (
        <TagChip key={tag.id} tag={tag} />
      ))}
    </div>
  );
}

export const CUSTOMER_COLUMNS: Column<Customer>[] = [
  {
    key: "name",
    header: "Customer",
    sortable: true,
    cell: (c) => <NameCell customer={c} />,
  },
  {
    key: "contact",
    header: "Contact",
    className: "text-(--brand-forest-deep)/75",
    cell: (c) => (
      <>
        {c.email && <span className="block break-all">{c.email}</span>}
        {c.phone && <span className="block tabular-nums">{c.phone}</span>}
        {!c.email && !c.phone && "-"}
      </>
    ),
  },
  {
    key: "postcode",
    header: "Postcode",
    sortable: true,
    className: "tabular-nums whitespace-nowrap",
    cell: (c) => c.postcode || "-",
  },
  {
    key: "bins",
    header: "Bins",
    className: "text-(--brand-forest-deep)/75",
    cell: (c) => binsToSummary(c.bins),
  },
  {
    key: "value",
    header: "Per clean",
    sortable: true,
    align: "right",
    className: "whitespace-nowrap tabular-nums",
    cell: (c) => (
      <>
        {c.totalPerClean > 0 ? money(c.totalPerClean) : "-"}
        <span className="block text-[12.5px] text-(--brand-forest-deep)/55">
          {PLAN_LABELS[c.plan]}
        </span>
      </>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    cell: (c) => <StatusSelect id={c.id} status={c.status} />,
  },
  {
    key: "updated",
    header: "Updated",
    sortable: true,
    className: "whitespace-nowrap text-(--brand-forest-deep)/60",
    cell: (c) => formatDate(c.updatedAt),
  },
];
