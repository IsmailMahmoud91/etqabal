"use client";
import { useState } from "react";
import Link from "next/link";
// Areas of one governorate at a time, biggest first.
export type CityBlock = { slug: string; nameAr: string; count: number; areas: { slug: string; nameAr: string; n: number }[] };
export default function CityAreas({ cities }: { cities: CityBlock[] }) {
  const [on, setOn] = useState(cities[0].slug), c = cities.find((x) => x.slug === on)!;
  return (
    <div className="city-areas">
      <div className="seg" role="group" aria-label="المحافظة">{cities.map((x) => <button type="button" key={x.slug} aria-pressed={x.slug === on} onClick={() => setOn(x.slug)}>{x.nameAr}</button>)}</div>
      <ul className="area-grid">{c.areas.map((a) => <li key={a.slug}><Link href={`/areas/${a.slug}/`}><b>{a.nameAr}</b><span>{a.n} مكان</span></Link></li>)}</ul>
    </div>
  );
}
