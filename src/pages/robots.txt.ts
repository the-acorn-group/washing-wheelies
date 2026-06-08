import type { APIRoute } from "astro";
import { site } from "@/lib/site";

export const GET: APIRoute = () => {
  const body = `User-agent: *
Allow: /
Disallow: /book/
Disallow: /admin/

Sitemap: ${site.url}/sitemap.xml
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
