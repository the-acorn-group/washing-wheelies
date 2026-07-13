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

// Zoom is locked: pinch-zoom in the installed app made the layout look odd,
// and maximum-scale=1 also stops iOS auto-zooming focused inputs. viewportFit
// lets the mobile tab bar pad itself around the iPhone home indicator.
export const viewport: Viewport = {
  themeColor: "#006938",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-(--brand-cream-soft) text-(--brand-forest-deep) flex flex-col">
      {children}
    </div>
  );
}
