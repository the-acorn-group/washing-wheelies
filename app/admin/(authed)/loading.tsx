import { PageHeader } from "./_components/page-header";
import { InlineBar } from "./_components/skeletons";
import {
  GREETING,
  LatestLoading,
  NeedsYouLoading,
  PipelineLoading,
  RevenuePlaceholder,
  StatTilesLoading,
  TodaysRoundLoading,
} from "./chrome";
import { formatDay } from "@/lib/admin-ui";
import { today } from "@/lib/jobs";

// The dashboard's real layout with the figures missing, rather than a screen
// of grey bars. Only the name in the greeting, the date's second half and the
// numbers themselves depend on a query; every heading here is fixed, so there
// is nothing to gain by hiding them for a round trip.
export default function LoadingDashboard() {
  return (
    <>
      <PageHeader
        title={GREETING}
        subtitle={
          <>
            {formatDay(today())} ·{" "}
            <InlineBar className="h-3.5 w-52" />
          </>
        }
      />
      <StatTilesLoading />
      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <TodaysRoundLoading />
          <RevenuePlaceholder />
        </div>
        <div className="space-y-5 lg:col-span-2">
          <NeedsYouLoading />
          <PipelineLoading />
          <LatestLoading />
        </div>
      </div>
    </>
  );
}
