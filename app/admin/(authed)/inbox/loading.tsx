import { Bar, Card } from "../_components/skeleton";

// A loading boundary here also lets Next prefetch this dynamic page's shell,
// so the Inbox tab swaps instantly rather than waiting on the database.
export default function LoadingInbox() {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <Bar className="h-8 w-32" />
        <Bar className="h-4 w-40" />
      </div>

      <div className="mt-5 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <div className="flex items-start justify-between gap-3">
              <Bar className="h-5 w-40" />
              <Bar className="h-6 w-20 rounded-full" />
            </div>
            <Bar className="mt-3 h-4 w-full max-w-md" />
            <Bar className="mt-2 h-3.5 w-28" />
          </Card>
        ))}
      </div>
    </>
  );
}
