import { Bar, Card } from "../../_components/skeleton";

// Skeleton for the customer detail page.
export default function LoadingCustomer() {
  return (
    <>
      <Bar className="h-4 w-28" />
      <Bar className="mt-4 h-8 w-64" />
      <Bar className="mt-2.5 h-4 w-44" />

      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-8">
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
          <Card>
            <Bar className="h-5 w-20" />
            <Bar className="mt-4 h-4 w-full" />
            <Bar className="mt-2.5 h-4 w-2/3" />
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <Bar className="h-5 w-24" />
            <Bar className="mt-4 h-20 w-full" />
          </Card>
          <Card>
            <Bar className="h-5 w-20" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="mt-4 border-l-2 border-black/10 pl-3.5">
                <Bar className="h-3 w-32" />
                <Bar className="mt-2 h-4 w-full" />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
