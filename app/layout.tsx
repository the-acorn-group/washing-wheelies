import type { Metadata } from "next";
import Script from "next/script";
import { Manrope } from "next/font/google";
import "./globals.css";
import { CookieBanner } from "./_components/cookie-banner";
import { site } from "@/lib/site";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Washing Wheelies · Doorstep wheelie-bin cleaning in Berkshire, Hampshire & Surrey",
    template: "%s · Washing Wheelies",
  },
  description:
    "Hot-pressure wheelie-bin cleaning across Berkshire, Hampshire and Surrey. Same-day as your collection. From £10 per bin.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Washing Wheelies",
    title: "Washing Wheelies · Doorstep wheelie-bin cleaning",
    description:
      "Doorstep wheelie-bin cleaning across Berkshire, Hampshire and Surrey. Same-day as your collection. From £10 per bin.",
    url: site.url,
  },
  twitter: {
    card: "summary_large_image",
    title: "Washing Wheelies · Doorstep wheelie-bin cleaning",
    description:
      "Doorstep wheelie-bin cleaning across Berkshire, Hampshire and Surrey. Same-day as your collection. From £10 per bin.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior tells Next the smooth scrolling in globals.css is
    // deliberate, so it suppresses it for route changes only: without it every
    // navigation animates the scroll back to the top.
    //
    // suppressHydrationWarning is here for the admin's sidebar script, which
    // stamps data-sidebar on <html> before React hydrates so the sidebar never
    // paints at the wrong width. Any pre-hydration write to an element React
    // rendered is a mismatch by definition — the server cannot know what is in
    // localStorage. It only covers this element's own attributes, not anything
    // nested inside, so a real mismatch in the tree still reports normally.
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-(--brand-ink)">
        {children}
        <CookieBanner />
        <SpeedInsights />
        <Analytics />
        <Script
          src="https://cdn.seline.com/seline.js"
          data-token="c2c8bd2692ec9e2"
          data-outbound="true"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
