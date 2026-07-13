import type { MetadataRoute } from "next";
import { allTowns, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const townEntries: MetadataRoute.Sitemap = allTowns.map((t) => ({
    url: `${site.url}/areas/${t.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    { url: site.url, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/commercial`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/areas`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...townEntries,
    { url: `${site.url}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${site.url}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/cookies`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
