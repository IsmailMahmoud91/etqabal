import type { MetadataRoute } from "next";
import { areas, schools, stats } from "@/lib/data";
import { SITE } from "@/lib/site";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const top = ["/", "/schools/", "/areas/", "/about/", "/privacy/"].map((u) => ({ url: SITE + u, lastModified: stats.built }));
  return [...top, ...areas.filter((a) => stats.perArea[a.slug]).map((a) => ({ url: `${SITE}/areas/${a.slug}/`, lastModified: stats.built })), ...schools.map((s) => ({ url: `${SITE}/schools/${s.slug}/`, lastModified: s.checked }))];
}
