import type { NextConfig } from "next";

// Applied to every response. frame-ancestors 'none' is the important one: a
// webmail client renders message HTML in a sandboxed iframe, so an email link
// without target="_blank" would load the site *inside* that frame, where the
// sandbox blocks every form submission. Refusing to be framed turns that into
// an obvious failure rather than a site that mysteriously stops working. It is
// also standard clickjacking protection for /admin.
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

const nextConfig: NextConfig = {
  experimental: {
    // Reuse dynamic page segments client-side for 30s so hopping between
    // admin tabs doesn't re-fetch every time. Admin mutations still show
    // immediately, the server actions revalidatePath, which busts this.
    staleTimes: {
      dynamic: 30,
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return retiredAreas.map((town) => ({
      source: `/areas/${town}`,
      destination: "/areas",
      permanent: true,
    }));
  },
};

export default nextConfig;
