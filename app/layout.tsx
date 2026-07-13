import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { CookieBanner } from "./_components/cookie-banner";
import { site } from "@/lib/site";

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

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-(--brand-ink)">
        {children}
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}
