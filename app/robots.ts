import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /admin and /reply only redirect to Packed Day now; /reply/ carries a
        // per-customer token, so it stays out of any index regardless.
        disallow: ["/book/", "/admin/", "/reply/"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
