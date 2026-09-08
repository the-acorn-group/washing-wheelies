// Native select arrows ignore padding and hug the right edge, so draw our own
// chevron inside the padding box instead.
const inputClass =
  "w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white";

export function Select({
  id,
  name,
  required = false,
  defaultValue,
  className = "",
  children,
}: {
  id: string;
  name: string;
  required?: boolean;
  defaultValue?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className="relative block w-full">
      <select
        id={id}
        name={name}
        required={required}
        defaultValue={defaultValue}
        className={`${inputClass} appearance-none pr-10 truncate ${className}`}
      >
        {children}
      </select>
      <svg
        aria-hidden
        width="14"
        height="14"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-(--brand-forest-deep)/50"
      >
        <path
          d="M3.5 6l4.5 4.5L12.5 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
