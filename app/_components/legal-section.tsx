export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-[1.25rem] font-semibold text-(--brand-forest-deep)">{title}</h2>
      <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-(--brand-forest-deep)/80 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:mt-2 [&_code]:bg-(--brand-cream-soft) [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[14px]">
        {children}
      </div>
    </section>
  );
}
