import type { Metadata, Viewport } from "next";

// The manifest is only linked here (not app/manifest.ts) so just the admin —
// not the marketing site — is installable to a phone's home screen. Its
// assets live at root-level paths because proxy.ts gates /admin/:path*.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  manifest: "/admin-manifest.webmanifest",
  // black-translucent draws the app under the iPhone status bar (white clock
  // text) — the glass strip below gives it a brand-green backdrop. Startup
  // images fill the white pre-HTML moment at cold launch; iOS only uses them
  // when the pixel dimensions match the device exactly (see scripts note in
  // the repo history — generated from ww-admin-512.png on brand cream).
  appleWebApp: {
    capable: true,
    title: "WW Admin",
    statusBarStyle: "black-translucent",
    startupImage: [
      { url: "/splash/ww-splash-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1206x2622.png", media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1242x2688.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/ww-splash-1320x2868.png", media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
    ],
  },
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
