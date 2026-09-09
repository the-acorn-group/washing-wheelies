import { PageHeader } from "../_components/page-header";

// The page's static chrome, in its own module so page.tsx and loading.tsx
// render the exact same markup — the same reason columns.tsx exists. This is
// what loading.tsx shows on navigation, so putting the real title and the real
// search box here is what stops them flashing as placeholders on every click.
//
// loading.tsx gets no searchParams, so it renders the unfiltered form; the
// page then renders it seeded with the current query.
export function CustomersHeader({
  search = "",
  status = "",
  tagId = 0,
}: {
  search?: string;
  status?: string;
  tagId?: number;
}) {
  return (
    <PageHeader title="Customers">
      <form
        action="/admin/customers"
        method="get"
        className="flex w-full sm:w-auto items-center gap-2"
      >
        {status && <input type="hidden" name="status" value={status} />}
        {tagId > 0 && <input type="hidden" name="tag" value={tagId} />}
        <input
          type="search"
          name="q"
          defaultValue={search}
          placeholder="Search name, email, postcode…"
          className="min-w-0 flex-1 sm:flex-none sm:w-64 rounded-md border border-black/20 bg-white px-3.5 py-2 text-[16px] outline-none focus:border-(--brand-forest-deep)"
        />
        <button
          type="submit"
          className="rounded-md bg-(--brand-forest-deep) px-4 py-2 text-[14px] font-medium text-white hover:bg-black"
        >
          Search
        </button>
      </form>
    </PageHeader>
  );
}
