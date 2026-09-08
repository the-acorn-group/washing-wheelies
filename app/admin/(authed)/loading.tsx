import { Bar, Card } from "./_components/skeleton";

// Skeleton for the customers list. Having a loading boundary here also lets
// Next prefetch the shell of these dynamic pages, so tab taps swap instantly.
export default function LoadingCustomers() {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <Bar className="h-8 w-40" />
        <Bar className="hidden sm:block h-9 w-80" />
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <Bar key={i} className="h-8 w-20" />
        ))}
      </div>

      <div className="mt-5 space-y-3 md:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <div className="flex items-start justify-between gap-3">
              <Bar className="h-5 w-36" />
              <Bar className="h-6 w-20 rounded-full" />
            </div>
            <Bar className="mt-3 h-4 w-48" />
            <Bar className="mt-2 h-4 w-56" />
          </Card>
        ))}
      </div>

      <Card className="mt-5 hidden md:block p-0 overflow-hidden">
        <div className="border-b border-black/10 px-4 py-3">
          <Bar className="h-4 w-64" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-black/5 last:border-0 px-4 py-4">
            <Bar className="h-4 w-40" />
            <Bar className="h-4 w-52" />
            <Bar className="h-4 w-20" />
            <Bar className="h-4 w-32" />
            <Bar className="h-6 w-24 rounded-full" />
          </div>
        ))}
      </Card>
    </>
  );
}
