import type { Metadata, Viewport } from "next";

// The manifest is only linked here (not app/manifest.ts) so just the admin —
// not the marketing site — is installable to a phone's home screen. Its
// assets live at root-level paths because proxy.ts gates /admin/:path*.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  manifest: "/admin-manifest.webmanifest",
  appleWebApp: { capable: true, title: "WW Admin", statusBarStyle: "default" },
  icons: { apple: "/ww-admin-touch-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#006938",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-(--brand-cream-soft) text-(--brand-forest-deep) flex flex-col">
      {children}
    </div>
  );
}
