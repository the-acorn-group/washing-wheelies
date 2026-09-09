import Link from "next/link";

// The title block every admin page opens with: heading, optional one-line
// subtitle, and a slot on the right for the page's primary control.

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  // ReactNode, not string: the dashboard streams the name into its greeting.
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-[13.5px] text-(--brand-forest-deep)/55">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

/** The amber "database isn't wired up yet" panel, shown by every data page. */
export function NotConfigured({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 max-w-2xl rounded-lg border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5 text-[14.5px] text-(--brand-forest-deep)/85">
      <p className="font-medium text-(--brand-forest-deep)">
        The CRM database isn&rsquo;t connected yet.
      </p>
      <p className="mt-2">{children}</p>
    </div>
  );
}

/** A pill link used for the status/scope filter rows above each table. */
export function FilterTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      className={`rounded-md border px-3 py-1.5 ${
        active
          ? "border-(--brand-forest-deep) bg-(--brand-forest-deep) text-white"
          : "border-black/15 bg-white text-(--brand-forest-deep)/75 hover:border-black/35"
      }`}
    >
      {children}
    </Link>
  );
}
