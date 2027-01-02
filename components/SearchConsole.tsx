"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { STAGE, TYPE } from "@/lib/labels";
import { AreaOptions, Icon, type AreaOpt, type CityOpt } from "./ui";
import { Mark } from "./Art";
import { gradeFor, nextSchoolYear } from "@/lib/age";

const KINDS: [string, string][] = [["school", "مدرسة"], ["nursery", "حضانة"], ["higher", "جامعة أو معهد"]];
// The one search box: what you want, where, and two narrowing choices. Everything else is a filter on the results page.
export default function SearchConsole({ areas, cities }: { areas: AreaOpt[]; cities: CityOpt[] }) {
  const router = useRouter();
  const [kind, setKind] = useState("school"); const [city, setCity] = useState(""); const [area, setArea] = useState(""); const [stage, setStage] = useState(""); const [type, setType] = useState(""); const [q, setQ] = useState(""); const [birth, setBirth] = useState("");
  const year = nextSchoolYear(), g = birth ? gradeFor(birth, year) : null;
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams({ kind });
    if (kind === "school") { if (stage) p.set("stage", stage); if (type) p.set("type", type); }
    if (city) p.set("city", city); if (area) p.set("area", area); if (q.trim()) p.set("q", q.trim());
    router.push(`/schools/?${p}`);
  };
  const useAge = () => { if (!g) return; if (g.stage === "nursery") setKind("nursery"); else { setKind("school"); setStage(g.stage); } };
  return (
    <form className="console" onSubmit={go} role="search" aria-label="بحث المدارس والحضانات والجامعات">
      <div className="ktabs" role="group" aria-label="بتدوّر على إيه؟">{KINDS.map(([k, t]) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}><Mark name={k} size={30} />{t}</button>)}</div>
      <div className="fields">
        {cities.length > 1 ? <label><span>المحافظة</span><select value={city} onChange={(e) => { const c = e.target.value; setCity(c); if (c && areas.find((a) => a.slug === area)?.city !== c) setArea(""); }}><option value="">كل المحافظات</option>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.nameAr}</option>)}</select></label> : null}
        <label><span>المنطقة</span><select value={area} onChange={(e) => setArea(e.target.value)}><option value="">كل المناطق</option><AreaOptions areas={areas} cities={cities} city={city} /></select></label>
        {kind === "school" ? <><label><span>المرحلة</span><select value={stage} onChange={(e) => setStage(e.target.value)}><option value="">كل المراحل</option>{["kg", "primary", "prep", "secondary"].map((k) => <option key={k} value={k}>{STAGE[k]}</option>)}</select></label>
          <label><span>نوع التعليم</span><select value={type} onChange={(e) => setType(e.target.value)}><option value="">كل الأنواع</option>{Object.entries(TYPE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label></> : null}
        <label className="grow"><span>الاسم (لو عارفه)</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتب جزء من الاسم" /></label>
        <button className="btn btn-primary go" type="submit"><Icon name="search" />ابحث</button>
      </div>
      {kind !== "higher" ? <details className="age"><summary>مش عارف ابنك يدخل صف إيه؟ احسبها من تاريخ ميلاده</summary>
        <div className="age-in"><label><span className="sr">تاريخ الميلاد</span><input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} /></label>
          {birth ? <p role="status">{g ? <>في سنة {year}/{year + 1} يناسبه <b>{g.label}</b>. <button type="button" className="link" onClick={useAge}>استخدمها في البحث</button><small>حسب سن 1 أكتوبر في المدارس الحكومية. الخاصة والدولية ممكن تختلف.</small></> : "التاريخ ده بره سن الحضانة والمدرسة."}</p> : null}</div></details> : null}
    </form>
  );
}
