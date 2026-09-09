import { FilterTabsSkeleton, TableSkeleton } from "../_components/skeletons";
import { CUSTOMER_COLUMNS } from "./columns";
import { CustomersHeader } from "./chrome";
import { CUSTOMER_STATUSES } from "@/lib/crm-types";

// Shown on every navigation to this route, and prefetched, so what goes here
// is what the click feels like. The header is the real one, not a placeholder:
// it needs no data, so there is no reason to grey out the title and the search
// box for a round trip. Only the counts and the rows are actually unknown.
export default function LoadingCustomers() {
  return (
    <>
      <CustomersHeader />
      <FilterTabsSkeleton count={CUSTOMER_STATUSES.length + 1} />
      <TableSkeleton columns={CUSTOMER_COLUMNS} />
    </>
  );
}
