import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SchoolProfile from "@/components/SchoolProfile";
import { cards } from "@/components/cards";
import { areaName, schools } from "@/lib/data";
import { getReviews } from "@/lib/reviews";
import { KIND, feeOf, pack, title } from "@/lib/labels";

export const dynamicParams = false;
export function generateStaticParams() { return schools.map((s) => ({ slug: s.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  return s ? { title: `${title(s)} — ${areaName(s.area)}`, description: `${KIND[s.kind]} في ${areaName(s.area)}: النوع، المراحل، التواصل والمكان بمصادرها.` } : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  if (!s) notFound();
  const fee = feeOf(s);
  // Similar: same area and kind; same type first, then the closest fees, then the most complete.
  const similar = cards.filter((x) => x.area === s.area && x.kind === s.kind && x.slug !== s.slug)
    .sort((a, b) => Number(b.type === s.type) - Number(a.type === s.type) || (fee && fee.cur === "EGP" ? (a.fee?.cur === "EGP" ? Math.abs(a.fee.min - fee.min) : Infinity) - (b.fee?.cur === "EGP" ? Math.abs(b.fee.min - fee.min) : Infinity) : 0) || b.score - a.score).slice(0, 6);
  return <SchoolProfile s={s} similar={similar.map(pack)} reviews={await getReviews(s.slug)} />;
}
