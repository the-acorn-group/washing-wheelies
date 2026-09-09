import { Bar, Card } from "../../_components/skeletons";
import {
  BackLink,
  CleansLoading,
  FiguresLoading,
  HistoryLoading,
  MessagesLoading,
  TasksLoading,
} from "./chrome";

// Matches the detail page's own chrome. Only the customer's name, their ref
// line and the figures themselves are unknown here — the way back, every panel
// heading and every figure label are fixed, so they are the real ones.
export default function LoadingCustomer() {
  return (
    <>
      <BackLink />
      <Bar className="mt-4 h-8 w-64" />
      <Bar className="mt-2.5 h-4 w-44" />

      <FiguresLoading />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <MessagesLoading />
          <CleansLoading />
          <Card>
            <Bar className="h-5 w-20" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <Bar className="h-3.5 w-20" />
                  <Bar className="mt-2 h-10 w-full" />
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="space-y-5 lg:col-span-2">
          <TasksLoading />
          <HistoryLoading />
        </div>
      </div>
    </>
  );
}
