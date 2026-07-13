import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-(--brand-cream-soft) text-(--brand-forest-deep) flex flex-col">
      {children}
    </div>
  );
}
