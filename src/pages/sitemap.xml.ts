import type { APIRoute } from "astro";
import { allTowns, site } from "@/lib/site";

export const prerender = true;

type Entry = { path: string; changeFrequency: "monthly" | "yearly"; priority: number };

const entries: Entry[] = [
  { path: "", changeFrequency: "monthly", priority: 1 },
  { path: "/commercial", changeFrequency: "monthly", priority: 0.8 },
  { path: "/areas", changeFrequency: "monthly", priority: 0.7 },
  ...allTowns.map((t): Entry => ({ path: `/areas/${t.slug}`, changeFrequency: "monthly", priority: 0.7 })),
  { path: "/contact", changeFrequency: "yearly", priority: 0.5 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookies", changeFrequency: "yearly", priority: 0.3 },
];

export const GET: APIRoute = () => {
  // The build's time, as Next stamped each request's.
  const lastModified = new Date().toISOString();
  const urls = entries
    .map(
      (e) => `<url>
<loc>${site.url}${e.path}</loc>
<lastmod>${lastModified}</lastmod>
<changefreq>${e.changeFrequency}</changefreq>
<priority>${e.priority}</priority>
</url>`,
    )
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
