import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.washingwheelies.co.uk";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/book/", "/admin/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
