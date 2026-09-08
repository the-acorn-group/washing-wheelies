import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /reply/ carries a per-customer token, so it stays out of any index
        // even though every page there also sends robots: noindex.
        disallow: ["/book/", "/admin/", "/reply/"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
