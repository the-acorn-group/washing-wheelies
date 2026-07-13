import Image from "next/image";

/**
 * Centered app-style frame for the admin auth screens: brand icon and
 * wordmark above a card, vertically centered with safe-area padding so it
 * sits nicely in the installed PWA.
 */
export function AuthShell({
  subtitle,
  children,
}: {
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 flex flex-col justify-center px-5 pt-[calc(env(safe-area-inset-top)+2.5rem)] pb-[calc(env(safe-area-inset-bottom)+2.5rem)]">
      <div className="mx-auto w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/ww-admin-192.png"
            alt=""
            width={72}
            height={72}
            priority
            className="rounded-2xl shadow-lg shadow-(--brand-forest-deep)/20"
          />
          <h1 className="mt-4 text-[1.45rem] leading-tight font-semibold tracking-tight">
            Washing Wheelies
          </h1>
          <p className="mt-1 text-[14px] text-(--brand-forest-deep)/60">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
