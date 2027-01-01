import Link from "next/link";
import type { School } from "@/lib/types";
import { STATUS, TYPE, KIND, monthAr, title } from "@/lib/labels";
import { areaName } from "@/lib/data";
import Logo from "./Logo";
import Thumb from "./Thumb";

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
export function Mono({ s, size = 52 }: { s: Pick<School, "nameAr" | "nameEn" | "id"> & { website?: string | null; fbPic?: string | null }; size?: number }) {
  const n = (s.nameAr || s.nameEn || "").replace(/^(المدرسة|المدارس|مدرسة|مدرسه|مدارس|حضانة|حضانه|روضة|معهد|معاهد|جامعة|كلية|أكاديمية|the)\s+/i, "");
  const tone = TONE[[...s.id].reduce((a, c) => a + c.charCodeAt(0), 0) % TONE.length];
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
export function SchoolCard({ s, distance }: { s: School; distance?: number }) {
  return (
    <article className="card">
      <Thumb preview={s.preview} fbPic={s.fbPic}><MapThumb lat={s.lat} lng={s.lng} /></Thumb>
      <div className="card-top">
        <Mono s={s} />
        <Stamp status={s.status} date={s.checked} />
      </div>
      <h3><Link href={`/schools/${s.slug}/`}>{title(s)}</Link></h3>
      {s.nameAr && s.nameEn ? <p className="en" dir="ltr">{s.nameEn}</p> : null}
      <p className="meta">{areaName(s.area)} · {s.type ? TYPE[s.type] : KIND[s.kind]}{distance != null ? ` · ${distance.toFixed(1)} كم` : ""}</p>
      <div className="tags">
        {s.curated ? <span className="tag tag-brand">تفاصيل أكتر</span> : null}
        {s.fees.length || s.feeRange ? <span className="tag">{s.feeRange && !s.fees.length ? `من ${s.feeRange.min.toLocaleString("en-US")} ج.م` : "فيها مصاريف"}</span> : null}
        {s.website ? <span className="tag">موقع رسمي</span> : null}
        {s.phones.length ? <span className="tag">تليفون</span> : null}
      </div>
    </article>
  );
}
