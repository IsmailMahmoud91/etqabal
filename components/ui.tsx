import Link from "next/link";
import type { School } from "@/lib/types";
import { STATUS, TYPE, KIND, CURR, GENDER, monthAr, title, areaLabel, feeShort, telHref, toneOf, type CardSchool } from "@/lib/labels";
import { CompareToggle } from "./CompareButton";
import Logo from "./Logo";
import Thumb from "./Thumb";
import { RatingLine } from "./Stars";
import { Skyline } from "./Art";

const ICON: Record<string, string> = { reviewed: "M5 10.5l3.2 3.2L15 6.8", auto: "M5 8h9l-3-3M15 12H6l3 3", stale: "M10 5.5V10l3 2" };
export function Stamp({ status, date }: { status: string; date?: string }) {
  return (
    <span className={`stamp stamp-${status}`}>
      <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d={ICON[status]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {STATUS[status]}{date ? ` · ${monthAr(date.slice(0, 7))}` : ""}
    </span>
  );
}
const TONE = ["#1f5f52", "#3d6fae", "#84487a", "#47607a", "#1c7350"];
// `tone` (slim card records) or `id` (full records) picks the colour; both give the same one for the same place.
export function Mono({ s, size = 52 }: { s: Pick<School, "nameAr" | "nameEn"> & { id?: string; tone?: number; website?: string | null; fbPic?: string | null }; size?: number }) {
  const n = (s.nameAr || s.nameEn || "").replace(/^(المدرسة|المدارس|مدرسة|مدرسه|مدارس|حضانة|حضانه|روضة|معهد|معاهد|جامعة|كلية|أكاديمية|the)\s+/i, "");
  const tone = TONE[s.tone ?? toneOf(s.id || "")];
  return <Logo website={s.website || null} fbPic={s.fbPic} size={size}><span className="mono" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.46, background: tone }}>{n.replace(/^ال/, "").slice(0, 1).toUpperCase()}</span></Logo>;
}
// Colour and drawing of a place: its education type when known, otherwise its kind.
export const toneKey = (s: { type: string | null; kind: string }) => s.type || s.kind;
// Decision card. Shows only facts we have: a missing fact is left out, except fees, where "not published" is itself the answer.
export function SchoolCard({ s, distance }: { s: CardSchool; distance?: number }) {
  const name = title(s);
  return (
    <article className={`card t-${toneKey(s)}`}>
      <div className="card-cover"><Thumb preview={s.preview}><Skyline /></Thumb></div>
      <div className="card-logo"><Mono s={s} size={60} /></div>
      <div className="card-body">
        <div className="card-head">
          <h3><Link href={`/schools/${s.slug}/`}>{name}</Link></h3>
          <p className="meta"><Icon name="pin" size={15} />{areaLabel(s.area)}{distance != null ? <b> · {distance < 10 ? distance.toFixed(1) : Math.round(distance)} كم منك</b> : null}</p>
        </div>
        <div className="badges"><span className="badge-type">{s.type ? TYPE[s.type] : KIND[s.kind]}</span>{s.gender ? <span>{GENDER[s.gender]}</span> : null}{s.rating ? <RatingLine r={s.rating} /> : null}</div>
        {s.stagesText || s.curricula.length ? <ul className="card-facts">
          {s.stagesText ? <li><Icon name="stairs" size={17} /><span className="sr">المراحل: </span>{s.stagesText}</li> : null}
          {s.curricula.length ? <li><Icon name="book" size={17} /><span className="sr">المناهج: </span>{s.curricula.map((c) => CURR[c] || c).join("، ")}</li> : null}
        </ul> : null}
      </div>
      <div className="card-fee">{s.fee ? <><span>المصاريف في السنة</span><b>{feeShort(s.fee)}</b></> : <span>المصاريف مش معلنة</span>}</div>
      <div className="card-actions">
        {s.phone ? <a className="btn btn-primary btn-sm" href={telHref(s.phone)} aria-label={`اتصل بـ ${name}`}><Icon name="call" size={17} />اتصل</a>
          : <a className="btn btn-sm" href={mapsSearch(name, areaLabel(s.area))} target="_blank" rel="noopener" aria-label={`دوّر على ${name} في خرائط جوجل`}><Icon name="pin" size={17} />على الخريطة</a>}
        {s.adm ? <a className="btn btn-sm" href={s.adm} target="_blank" rel="noopener" aria-label={`صفحة التقديم: ${name}`}>التقديم</a> : null}
        <CompareToggle slug={s.slug} name={name} />
      </div>
    </article>
  );
}
// Documented Google Maps search link: opens the place by name, where its photos, reviews and directions are.
export const mapsSearch = (...parts: (string | null | undefined)[]) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.filter(Boolean).join(" "))}`;
const PATHS: Record<string, string> = {
  call: "M5 3.5h3l1.2 3.6-1.8 1.3a9 9 0 0 0 4.2 4.2l1.3-1.8 3.6 1.2v3c0 .8-.7 1.5-1.5 1.5C8.6 16.5 3.5 11.4 3.5 5c0-.8.7-1.5 1.5-1.5z",
  chat: "M10 3a7 7 0 0 0-6 10.600L3 17l3.500-.9A7 7 0 1 0 10 3zM7.500 7.500c0 3 2 5 5 5l.8-1.500-1.700-.9-.8.7c-.8-.3-1.300-.8-1.600-1.600l.7-.8-.9-1.700z",
  web: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM3 10h14M10 3c2.2 2 2.2 12 0 14M10 3c-2.2 2-2.2 12 0 14",
  pin: "M10 17.5s5-4.6 5-8.5a5 5 0 0 0-10 0c0 3.9 5 8.5 5 8.5zM10 7.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
  page: "M12.500 17v-6h2.200l.4-2.600h-2.600V6.800c0-.8.4-1.300 1.400-1.300h1.300V3.200A14 14 0 0 0 13.300 3c-2 0-3.400 1.200-3.400 3.400v2H7.500V11h2.400v6",
  form: "M6 3.5h8v13H6zM8.5 7.5l1 1 2-2M8.5 12h3",
  mail: "M3 5h14v10H3zM3.500 5.500 10 11l6.500-5.500",
  stairs: "M3 16.500h14M4 16.500v-4h4v-4h4v-4h4v12",
  book: "M10 5.500C8 4 5.500 4 3 4.500v10.500c2.500-.5 5-.5 7 1 2-1.500 4.500-1.500 7-1V4.500C14.500 4 12 4 10 5.500zM10 5.500V16",
  people: "M7 9.500a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400zM2.500 16c0-2.800 2-4.500 4.500-4.500s4.500 1.700 4.500 4.500M13.500 9.500a2.200 2.200 0 1 0 0-4.400M14 11.700c2 .2 3.500 1.700 3.500 4.300",
  money: "M3 5.500h14v9H3zM10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5.500 8v.1M14.500 12v.1",
  search: "M9 3.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM13 13l4 4",
  tag: "M3.500 10V3.500H10l6.500 6.500-6.500 6.500zM7 7h.1",
  check: "M4 10.500l4 4 8-9", camera: "M3 6.500h3L7.500 4.500h5L14 6.500h3v9H3zM10 8.200a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400z",
  flag: "M5 17V3.500h9l-2 3.500 2 3.500H5",
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg className="ico" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
// Options of an area <select>: one city = a flat list; several cities and none chosen = grouped by city.
export type AreaOpt = { slug: string; nameAr: string; city: string; count?: number };
export type CityOpt = { slug: string; nameAr: string; count?: number };
export function AreaOptions({ areas, cities, city }: { areas: AreaOpt[]; cities: CityOpt[]; city: string }) {
  const opt = (a: AreaOpt) => <option key={a.slug} value={a.slug}>{a.nameAr}{a.count != null ? ` (${a.count})` : ""}</option>;
  if (city) return <>{areas.filter((a) => a.city === city).map(opt)}</>;
  if (cities.length < 2) return <>{areas.map(opt)}</>;
  return <>{cities.map((c) => <optgroup key={c.slug} label={c.nameAr}>{areas.filter((a) => a.city === c.slug).map(opt)}</optgroup>)}</>;
}
