import type { APIRoute } from "astro";
import { site } from "@/lib/site";

// Was app/robots.ts (Next's MetadataRoute.Robots).
export const GET: APIRoute = () => {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /book/",
    "Disallow: /admin/",
    "",
    `Sitemap: ${site.url}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
