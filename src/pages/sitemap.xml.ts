import type { APIRoute } from "astro";
import { allTowns, site } from "@/lib/site";

// Was app/sitemap.ts (Next's MetadataRoute.Sitemap). Written by hand rather
// than via @astrojs/sitemap so the per-route priorities and change frequencies
// stay exactly as they were.
type Entry = {
  url: string;
  changeFrequency: "monthly" | "yearly";
  priority: number;
};

export const GET: APIRoute = () => {
  const lastModified = new Date().toISOString();

  const entries: Entry[] = [
    { url: site.url, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/commercial`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/areas`, changeFrequency: "monthly", priority: 0.7 },
    ...allTowns.map((t) => ({
      url: `${site.url}/areas/${t.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${site.url}/contact`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${site.url}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/cookies`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${e.url}</loc>
    <lastmod>${lastModified}</lastmod>
    <changefreq>${e.changeFrequency}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
};
