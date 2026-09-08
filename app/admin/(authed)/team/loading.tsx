import { Bar, Card } from "../_components/skeleton";

// Skeleton for the team page.
export default function LoadingTeam() {
  return (
    <div className="space-y-8">
      <div>
        <Bar className="h-7 w-24" />
        <Bar className="mt-3 h-4 w-72" />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/10 px-4 py-3">
          <Bar className="h-4 w-48" />
        </div>
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-black/5 last:border-0 px-4 py-4">
            <Bar className="h-4 w-32" />
            <Bar className="h-4 w-56" />
            <Bar className="hidden sm:block h-4 w-32" />
          </div>
        ))}
      </Card>

      <Card>
        <Bar className="h-5 w-36" />
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i}>
              <Bar className="h-3.5 w-16" />
              <Bar className="mt-2 h-10 w-full" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
