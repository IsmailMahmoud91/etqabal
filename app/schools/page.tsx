import type { Metadata } from "next";
import Results from "@/components/Results";
import { COVERAGE, areas, cities, stats } from "@/lib/data";
export const metadata: Metadata = { title: "بحث المدارس والحضانات والجامعات" };
// The records themselves are not in this page: Results fetches /data/cards.json (see components/useCards.ts). Areas with no place are not offered.
export default function Page() { return <Results areas={areas.filter((a) => stats.perArea[a.slug]).map((a) => ({ slug: a.slug, nameAr: a.nameAr, city: a.city }))} cities={cities.map((c) => ({ slug: c.slug, nameAr: c.nameAr }))} coverage={COVERAGE} />; }
