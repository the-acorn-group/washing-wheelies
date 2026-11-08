import type { APIRoute } from "astro";
import { site } from "@/lib/site";

export const prerender = true;

// /admin and /reply only redirect to Packed Day now; /reply/ carries a
// per-customer token, so it stays out of any index regardless.
export const GET: APIRoute = () =>
  new Response(
    `User-Agent: *
Allow: /
Disallow: /book/
Disallow: /admin/
Disallow: /reply/

Sitemap: ${site.url}/sitemap.xml
`,
    { headers: { "Content-Type": "text/plain" } },
  );
