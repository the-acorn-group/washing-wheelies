import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Applied to every response. frame-ancestors 'none' is the important one: a
// webmail client renders message HTML in a sandboxed iframe, so an email link
// without target="_blank" would load the site *inside* that frame, where the
// sandbox blocks every form submission. Refusing to be framed turns that into
// an obvious failure rather than a site that mysteriously stops working. It is
// also standard clickjacking protection.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

// Towns that dropped out of site.towns when Berkshire coverage shrank to the
// Bracknell Forest / Wokingham corner. generateStaticParams no longer builds
// their pages, so without these the old URLs 404 on whatever inbound links and
// search traffic they still hold.
const retiredAreas = ["reading", "newbury", "maidenhead", "windsor"];

// The CRM moved to Packed Day, message threads and all, keeping each thread's
// token. Emails sent before the move link to /reply/<token> here, so those
// links carry on to the same conversation there. Packed Day's reply page is
// addressed by the business's slug as well as the token.
const packedDaySlug = process.env.PACKED_DAY_SLUG || "washing-wheelies";

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      ...retiredAreas.map((town) => ({
        source: `/areas/${town}`,
        destination: "/areas",
        permanent: true,
      })),
      {
        source: "/reply/:token",
        destination: `https://www.packed.day/reply/${packedDaySlug}/:token`,
        permanent: true,
      },
      // The old booking wizard's steps. The booking is Packed Day's form now,
      // reached from the postcode check, and the wizard's draft (which these
      // read) is gone, so each lands on the check; a ?postcode= comes along.
      ...["bins", "when", "details", "done", "resume", "expired"].map((step) => ({
        source: `/book/${step}`,
        destination: "/book",
        permanent: true,
      })),
      // Bookmarks and the old installed admin app.
      { source: "/admin/:path*", destination: "https://www.packed.day/admin", permanent: false },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "fabrio-oj",
  project: "washing-wheelies",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
