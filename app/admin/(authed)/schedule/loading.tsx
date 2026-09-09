import { TableSkeleton } from "../_components/skeletons";
import { JOB_COLUMNS } from "./columns";
import { ScheduleHeader, ScopeTabs, SummaryPlaceholder } from "./chrome";

// The header and the scope tabs need no data, so they are the real ones here
// rather than placeholders — this is what is on screen for the round trip, and
// greying out a title you already know is just a flash. Only the summary line
// and the table are genuinely unknown.
export default function LoadingSchedule() {
  return (
    <>
      <ScheduleHeader subtitle={<SummaryPlaceholder />} />
      <ScopeTabs />
      <TableSkeleton columns={JOB_COLUMNS} />
    </>
  );
}
