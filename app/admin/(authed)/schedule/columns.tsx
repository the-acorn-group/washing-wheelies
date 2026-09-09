import Link from "next/link";
// The schedule table's shape, shared by page.tsx and loading.tsx so the
// skeleton and the real thing occupy identical space.

import type { Column } from "../_components/data-table";
import type { JobWithCustomer } from "@/lib/crm-types";
import { formatDay, money, relativeDay } from "@/lib/admin-ui";
import { JobPaidToggle, JobStatusSelect, RemoveJobButton } from "./job-controls";

/** Red only for work that has actually slipped: still scheduled, date passed. */
export function isOverdue(job: JobWithCustomer, now: string): boolean {
  return job.status === "scheduled" && job.scheduledFor < now;
}

export function jobColumns(now: string): Column<JobWithCustomer>[] {
  return [
    {
      key: "date",
      header: "Date",
      sortable: true,
      className: "whitespace-nowrap",
      cell: (job) => (
        <>
          <span className="font-medium">{formatDay(job.scheduledFor)}</span>
          <span
            className={`block text-[12.5px] ${
              isOverdue(job, now) ? "font-medium text-rose-700" : "text-(--brand-forest-deep)/55"
            }`}
          >
            {relativeDay(job.scheduledFor, now) || job.scheduledFor}
          </span>
        </>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      cell: (job) => (
        <>
          <Link href={`/admin/customers/${job.customerId}`} className="font-medium hover:underline">
            {job.customerName}
          </Link>
          {job.customerAddress && (
            <span className="block text-[13px] text-(--brand-forest-deep)/60">
              {job.customerAddress}
            </span>
          )}
        </>
      ),
    },
    {
      key: "postcode",
      header: "Postcode",
      className: "tabular-nums whitespace-nowrap",
      cell: (job) => job.customerPostcode || "-",
    },
    {
      key: "price",
      header: "Price",
      sortable: true,
      align: "right",
      className: "tabular-nums whitespace-nowrap",
      cell: (job) => money(job.price),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (job) => <JobStatusSelect id={job.id} status={job.status} />,
    },
    {
      key: "paid",
      header: "Payment",
      cell: (job) => <JobPaidToggle id={job.id} paid={job.paid} disabled={job.status !== "done"} />,
    },
    { key: "actions", header: "", align: "right", cell: (job) => <RemoveJobButton id={job.id} /> },
  ];
}

/** Header-only copy for the skeleton, which needs no row data to build. */
export const JOB_COLUMNS = jobColumns("");
