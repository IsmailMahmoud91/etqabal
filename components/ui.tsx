import Link from "next/link";
import type { School } from "@/lib/types";
import { STATUS, TYPE, KIND, CURR, GENDER, monthAr, title, areaLabel, feeShort, telHref, toneOf, type CardSchool } from "@/lib/labels";
import { CompareToggle } from "./CompareButton";
import Logo from "./Logo";
import Thumb from "./Thumb";
import { RatingLine } from "./Stars";

const ICON: Record<string, string> = { reviewed: "M5 10.5l3.2 3.2L15 6.8", auto: "M5 8h9l-3-3M15 12H6l3 3", stale: "M10 5.5V10l3 2" };
export function Stamp({ status, date }: { status: string; date?: string }) {
  return (
    <span className={`stamp stamp-${status}`}>
      <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d={ICON[status]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {STATUS[status]}{date ? ` · ${monthAr(date.slice(0, 7))}` : ""}
    </span>
  );
}
export function Missing({ what }: { what: string }) {
  return <p className="missing"><Stamp status="stale" /> {what} مش متوفرة عندنا لسه بمصدر موثوق. مش هنكتب رقم من غير مصدر.</p>;
}
const TONE = ["#1f5f52", "#3d6fae", "#84487a", "#47607a", "#1c7350"];
// `tone` (slim card records) or `id` (full records) picks the colour; both give the same one for the same place.
export function Mono({ s, size = 52 }: { s: Pick<School, "nameAr" | "nameEn"> & { id?: string; tone?: number; website?: string | null; fbPic?: string | null }; size?: number }) {
  const n = (s.nameAr || s.nameEn || "").replace(/^(المدرسة|المدارس|مدرسة|مدرسه|مدارس|حضانة|حضانه|روضة|معهد|معاهد|جامعة|كلية|أكاديمية|the)\s+/i, "");
  const tone = TONE[s.tone ?? toneOf(s.id || "")];
  return <Logo website={s.website || null} fbPic={s.fbPic} size={size}><span className="mono" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.46, background: tone }}>{n.replace(/^ال/, "").slice(0, 1).toUpperCase()}</span></Logo>;
}
export function Lens({ size = 200, className = "" }: { size?: number; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 120 120" width={size} height={size} className={className}><path d="M78 78l30 30" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" /><circle cx="52" cy="52" r="38" fill="none" stroke="currentColor" strokeWidth="9" /></svg>;
}
// A small map of the place (OpenStreetMap tile) so every card has a real visual of where it is.
export function MapThumb({ lat, lng }: { lat: number | null; lng: number | null }) {
  if (lat == null || lng == null) return <div className="thumb thumb-none" aria-hidden="true" />;
  const z = 16, n = 2 ** z, xf = ((lng + 180) / 360) * n, r = (lat * Math.PI) / 180, yf = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
  const x = Math.floor(xf), y = Math.floor(yf), px = (xf - x) * 100, py = (yf - y) * 100;
  return <div className="thumb" aria-hidden="true"><img src={`https://tile.openstreetmap.org/${z}/${x}/${y}.png`} alt="" loading="lazy" style={{ objectPosition: `${px}% ${py}%` }} /><span className="pin" /></div>;
}
// Decision card: fees first, then stages, curricula; type / area / gender as tags; contact shortcuts and compare at the bottom.
// Fees, stages and curricula rows are always there, so a missing fact reads as missing. The rating row shows only when a named
// external source has one: we never show an empty or invented rating.
export function SchoolCard({ s, distance }: { s: CardSchool; distance?: number }) {
  const name = title(s), na = <span className="na">غير متوفر</span>;
  return (
    <article className="card">
      <div className="card-media">
        <Thumb preview={s.preview} fbPic={s.fbPic}><MapThumb lat={s.lat} lng={s.lng} /></Thumb>
        <Mono s={s} />
      </div>
      <div className="card-head">
        <h3><Link href={`/schools/${s.slug}/`}>{name}</Link></h3>
        <p className="meta">{[s.type ? TYPE[s.type] : KIND[s.kind], s.gender ? GENDER[s.gender] : null, areaLabel(s.area)].filter(Boolean).join(" · ")}{distance != null ? <b> · {distance < 10 ? distance.toFixed(1) : Math.round(distance)} كم منك</b> : null}</p>
      </div>
      <dl className="facts">
        <div className="fact-fee"><dt>المصاريف في السنة</dt><dd>{s.fee ? <>{feeShort(s.fee)}<small>حسب {s.fee.src}{s.fee.year ? ` · ${s.fee.year}` : ""}</small></> : <span className="na">غير متوفرة</span>}</dd></div>
        {s.rating ? <div className="fact-rate"><dt>التقييم</dt><dd><RatingLine r={s.rating} /></dd></div> : null}
        <div><dt>المراحل</dt><dd>{s.stagesText || na}</dd></div>
        <div><dt>المناهج</dt><dd>{s.curricula.length ? s.curricula.map((c) => CURR[c] || c).join(" · ") : na}</dd></div>
      </dl>
      <div className="card-foot"><Stamp status={s.status} date={s.checked} /></div>
      <div className="card-actions">
        {s.phone ? <a className="btn btn-primary btn-sm" href={telHref(s.phone)} aria-label={`اتصل بـ ${name}`}>اتصل</a> : <span className="btn btn-sm btn-none">مفيش تليفون</span>}
        {s.adm ? <a className="btn btn-sm" href={s.adm} aria-label={`صفحة التقديم: ${name}`}>التقديم</a> : null}
        <CompareToggle slug={s.slug} name={name} />
      </div>
    </article>
  );
}
const PATHS: Record<string, string> = {
  call: "M5 3.5h3l1.2 3.6-1.8 1.3a9 9 0 0 0 4.2 4.2l1.3-1.8 3.6 1.2v3c0 .8-.7 1.5-1.5 1.5C8.6 16.5 3.5 11.4 3.5 5c0-.8.7-1.5 1.5-1.5z",
  chat: "M4 4.5h12v9H9l-3.5 3v-3H4z",
  web: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM3 10h14M10 3c2.2 2 2.2 12 0 14M10 3c-2.2 2-2.2 12 0 14",
  pin: "M10 17.5s5-4.6 5-8.5a5 5 0 0 0-10 0c0 3.9 5 8.5 5 8.5zM10 7.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
  page: "M5 3.5h10v13H5zM7.5 7h5M7.5 10h5M7.5 13h3",
  form: "M6 3.5h8v13H6zM8.5 7.5l1 1 2-2M8.5 12h3",
};
export function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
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
