"use client";

import { useOptimistic, useTransition } from "react";
import { quickSetStatus } from "../../actions";
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from "@/lib/admin-ui";
import { CUSTOMER_STATUSES, type CustomerStatus } from "@/lib/crm-types";

// Inline status control for list rows: changes apply immediately
// (optimistically) and persist via a server action — no navigation.
export function StatusSelect({ id, status }: { id: number; status: CustomerStatus }) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);

  return (
    <select
      value={shown}
      disabled={pending}
      aria-label="Status"
      onChange={(e) => {
        const next = e.target.value as CustomerStatus;
        startTransition(async () => {
          setShown(next);
          await quickSetStatus(id, next);
        });
      }}
      className={`appearance-none rounded-full px-2.5 py-1 pr-6 text-[12.5px] font-medium cursor-pointer border-0 outline-none focus:ring-2 focus:ring-(--brand-forest-deep)/30 disabled:opacity-60 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%226%22 viewBox=%220 0 8 6%22><path d=%22M1 1l3 3 3-3%22 fill=%22none%22 stroke=%22black%22 stroke-opacity=%220.45%22 stroke-width=%221.5%22 stroke-linecap=%22round%22/></svg>')] bg-no-repeat bg-[position:right_0.6rem_center] ${STATUS_BADGE_CLASSES[shown]}`}
    >
      {CUSTOMER_STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
