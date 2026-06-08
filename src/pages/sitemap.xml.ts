import type { APIRoute } from "astro";
import { allTowns, site } from "@/lib/site";

type Entry = { url: string; changefreq: string; priority: number };

export const GET: APIRoute = () => {
  const now = new Date().toISOString();

  const entries: Entry[] = [
    { url: site.url, changefreq: "monthly", priority: 1 },
    { url: `${site.url}/commercial`, changefreq: "monthly", priority: 0.8 },
    { url: `${site.url}/areas`, changefreq: "monthly", priority: 0.7 },
    ...allTowns.map((t) => ({
      url: `${site.url}/areas/${t.slug}`,
      changefreq: "monthly",
      priority: 0.7,
    })),
    { url: `${site.url}/contact`, changefreq: "yearly", priority: 0.5 },
    { url: `${site.url}/privacy`, changefreq: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, changefreq: "yearly", priority: 0.3 },
    { url: `${site.url}/cookies`, changefreq: "yearly", priority: 0.3 },
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `  <url><loc>${e.url}</loc><lastmod>${now}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
