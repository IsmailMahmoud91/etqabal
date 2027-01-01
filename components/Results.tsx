"use client";
import { useEffect, useMemo, useState } from "react";
import type { School } from "@/lib/types";
import { KINDS, STAGE, TYPE } from "@/lib/labels";
import { SchoolCard } from "./ui";

type A = { slug: string; nameAr: string };
const dist = (a: [number, number], b: [number, number]) => { const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const fold = (s: string) => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
export default function Results({ schools, areas }: { schools: School[]; areas: A[] }) {
  const [f, setF] = useState({ kind: "school", type: "", area: "", stage: "", q: "", rich: false, site: false });
  const [sort, setSort] = useState<"rich" | "name" | "near" | "fee">("rich");
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [geoErr, setGeoErr] = useState(""); const [n, setN] = useState(30); const [ready, setReady] = useState(false);
  useEffect(() => { const p = new URLSearchParams(window.location.search); setF((x) => ({ ...x, kind: p.get("kind") || "school", type: p.get("type") || "", area: p.get("area") || "", stage: p.get("stage") || "", q: p.get("q") || "" })); setReady(true); }, []);
  useEffect(() => { if (!ready) return; const p = new URLSearchParams(); for (const k of ["kind", "type", "area", "stage", "q"] as const) if (f[k]) p.set(k, f[k]); window.history.replaceState(null, "", `?${p}`); setN(30); }, [f, ready]);
  const set = (k: string, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const list = useMemo(() => {
    const q = fold(f.q.trim());
    let r = schools.filter((s) => s.kind === f.kind && (!f.type || s.type === f.type) && (!f.area || s.area === f.area) && (!f.stage || s.stages.includes(f.stage)) && (!f.rich || s.curated) && (!f.site || s.website) && (!q || fold(`${s.nameAr || ""} ${s.nameEn || ""}`).includes(q)));
    const nm = (s: School) => s.nameAr || s.nameEn || "";
    if (sort === "near" && pos) r = r.filter((s) => s.lat != null).sort((a, b) => dist(pos, [a.lat!, a.lng!]) - dist(pos, [b.lat!, b.lng!]));
    else if (sort === "fee") r = r.filter((s) => s.feeRange || s.fees.length).sort((a, b) => (a.feeRange?.min ?? a.fees[0]?.amount ?? 0) - (b.feeRange?.min ?? b.fees[0]?.amount ?? 0));
    else if (sort === "name") r = [...r].sort((a, b) => nm(a).localeCompare(nm(b), "ar"));
    return r;
  }, [schools, f, sort, pos]);
  const near = () => { if (!navigator.geolocation) return setGeoErr("المتصفح مش بيدعم تحديد المكان."); navigator.geolocation.getCurrentPosition((p) => { setPos([p.coords.latitude, p.coords.longitude]); setSort("near"); setGeoErr(""); }, () => setGeoErr("ما قدرناش نحدد مكانك. اسمح للمتصفح بالوصول للموقع وجرّب تاني.")); };
  const areaName = areas.find((a) => a.slug === f.area)?.nameAr;
  return (
    <>
      <section className="band"><div className="wrap">
        <h1>{list.length} {f.kind === "school" ? "مدرسة" : f.kind === "nursery" ? "حضانة" : "جامعة ومعهد"}{areaName ? ` في ${areaName}` : " في القاهرة"}</h1>
        <div className="seg seg-on-dark" role="group" aria-label="القسم">{Object.entries(KINDS).map(([k, t]) => <button key={k} aria-pressed={f.kind === k} onClick={() => setF((x) => ({ ...x, kind: k, type: "", stage: "" }))}>{t}</button>)}</div>
      </div></section>
      <div className="wrap results">
        <aside className="filters" aria-label="الفلاتر">
          <label><span>اسم المكان</span><input type="search" value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="اكتب جزء من الاسم" /></label>
          <label><span>المنطقة</span><select value={f.area} onChange={(e) => set("area", e.target.value)}><option value="">كل المناطق</option>{areas.map((a) => <option key={a.slug} value={a.slug}>{a.nameAr}</option>)}</select></label>
          <details className="more-filters"><summary>فلاتر أكتر</summary>
          {f.kind === "school" ? <fieldset><legend>المرحلة (من اسم المدرسة)</legend>{["primary", "prep", "secondary"].map((k) => <label key={k} className="check"><input type="radio" name="stage" checked={f.stage === k} onChange={() => set("stage", k)} />{STAGE[k]}</label>)}<label className="check"><input type="radio" name="stage" checked={!f.stage} onChange={() => set("stage", "")} />كل المراحل</label></fieldset> : null}
          <fieldset><legend>البيانات المتاحة</legend><label className="check"><input type="checkbox" checked={f.rich} onChange={(e) => set("rich", e.target.checked)} />فيها تفاصيل أكتر</label><label className="check"><input type="checkbox" checked={f.site} onChange={(e) => set("site", e.target.checked)} />ليها موقع رسمي</label></fieldset>
          </details>
        </aside>
        <div className="results-main">
          {f.kind === "school" ? <div className="typebar"><span className="lbl" id="tb">نوع التعليم</span><div className="chips" role="group" aria-labelledby="tb"><button className="chip chip-lg" aria-pressed={!f.type} onClick={() => set("type", "")}>كل الأنواع</button>{Object.entries(TYPE).map(([k, t]) => <button key={k} className="chip chip-lg" aria-pressed={f.type === k} onClick={() => set("type", k)}>{t}</button>)}</div></div> : null}
          <div className="sortbar"><span>رتّب بـ</span><button className="chip" aria-pressed={sort === "rich"} onClick={() => setSort("rich")}>الأكتر تفاصيل</button><button className="chip" aria-pressed={sort === "name"} onClick={() => setSort("name")}>الاسم</button><button className="chip" aria-pressed={sort === "fee"} onClick={() => setSort("fee")}>الأقل مصاريف</button><button className="chip" aria-pressed={sort === "near"} onClick={near}>الأقرب ليّ</button></div>
          {geoErr ? <p className="hint" role="alert">{geoErr}</p> : null}
          {list.length ? <div className="grid">{list.slice(0, n).map((s) => <SchoolCard key={s.slug} s={s} distance={sort === "near" && pos && s.lat != null ? dist(pos, [s.lat, s.lng!]) : undefined} />)}</div>
            : <div className="empty"><b>مفيش نتائج بالاختيارات دي</b><span>جرّب نوع تاني أو وسّع المنطقة. النوع بيتحدد من اسم المكان، فبعض الأماكن نوعها لسه غير محدد وبتظهر تحت "كل الأنواع".</span></div>}
          {list.length > n ? <button className="btn more" onClick={() => setN(n + 30)}>اعرض أكتر ({list.length - n} باقي)</button> : null}
        </div>
      </div>
    </>
  );
}
