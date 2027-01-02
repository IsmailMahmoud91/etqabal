import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SchoolProfile from "@/components/SchoolProfile";
import { cards } from "@/components/cards";
import { areaName, schools } from "@/lib/data";
import { getReviews } from "@/lib/reviews";
import { KIND, TYPE, feeFull, feeOf, pack, stagesText, title } from "@/lib/labels";
import { SITE } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() { return schools.map((s) => ({ slug: s.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  if (!s) return {};
  const fee = feeOf(s), t = `${title(s)} — ${areaName(s.area)}`, d = [`${s.type ? `مدرسة ${TYPE[s.type]}` : KIND[s.kind]} في ${areaName(s.area)}`, stagesText(s), fee ? `مصاريف ${feeFull(fee)}` : null, s.phones[0] ? `تليفون ${s.phones[0]}` : null].filter(Boolean).join(" · ");
  return { title: t, description: d, alternates: { canonical: `${SITE}/schools/${s.slug}/` }, openGraph: { title: t, description: d, url: `${SITE}/schools/${s.slug}/` } };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  if (!s) notFound();
  const fee = feeOf(s);
  // Similar: same area and kind; same type first, then the closest fees, then the most complete.
  const similar = cards.filter((x) => x.area === s.area && x.kind === s.kind && x.slug !== s.slug)
    .sort((a, b) => Number(b.type === s.type) - Number(a.type === s.type) || (fee && fee.cur === "EGP" ? (a.fee?.cur === "EGP" ? Math.abs(a.fee.min - fee.min) : Infinity) - (b.fee?.cur === "EGP" ? Math.abs(b.fee.min - fee.min) : Infinity) : 0) || b.score - a.score).slice(0, 6);
  const ld = { "@context": "https://schema.org", "@type": s.kind === "nursery" ? "Preschool" : s.kind === "higher" ? "CollegeOrUniversity" : "School", name: title(s), alternateName: s.nameEn && s.nameAr ? s.nameEn : undefined, url: s.website || `${SITE}/schools/${s.slug}/`, telephone: s.phones[0], email: s.email || undefined, address: { "@type": "PostalAddress", streetAddress: s.address || undefined, addressLocality: areaName(s.area), addressCountry: "EG" }, geo: s.lat != null ? { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng } : undefined };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} /><SchoolProfile s={s} similar={similar.map(pack)} reviews={await getReviews(s.slug)} /></>;
}
