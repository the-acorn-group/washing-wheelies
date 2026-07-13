import type { Metadata, Viewport } from "next";

// The manifest is only linked here (not app/manifest.ts) so just the admin —
// not the marketing site — is installable to a phone's home screen. Its
// assets live at root-level paths because proxy.ts gates /admin/:path*.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  manifest: "/admin-manifest.webmanifest",
  // black-translucent draws the app under the iPhone status bar (white clock
  // text) — the glass strip below gives it a brand-green backdrop.
  appleWebApp: { capable: true, title: "WW Admin", statusBarStyle: "black-translucent" },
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
    <div
      data-admin-shell
      className="min-h-screen bg-(--brand-cream-soft) text-(--brand-forest-deep) flex flex-col"
    >
      {/* Phone status-bar backdrop: green glass that blurs content scrolling
          beneath the clock. Zero-height in a normal browser tab (no inset). */}
      <div
        aria-hidden
        className="md:hidden fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-(--brand-forest)/80 backdrop-blur-xl backdrop-saturate-150"
      />
      {children}
    </div>
  );
}
