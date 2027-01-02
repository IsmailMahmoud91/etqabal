"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { BUDGETS, CURR, GENDER, KINDS, RATING_MIN, STAGE, TYPE, byRating, inBudget, type CardSchool } from "@/lib/labels";
import { AreaOptions, Icon, SchoolCard, mapsSearch, type AreaOpt, type CityOpt } from "./ui";
import { Mark } from "./Art";
import { useCards } from "./useCards";

type F = { kind: string; type: string; city: string; area: string; stage: string; curr: string; gender: string; budget: string; q: string; fee: boolean; phone: boolean; adm: boolean; site: boolean; r4: boolean };
type Sort = "rich" | "rating" | "fee" | "feeDesc" | "name" | "near";
const EMPTY: F = { kind: "school", type: "", city: "", area: "", stage: "", curr: "", gender: "", budget: "", q: "", fee: false, phone: false, adm: false, site: false, r4: false };
const STR = ["type", "city", "area", "stage", "curr", "gender", "budget", "q"] as const, BOOL = ["fee", "phone", "adm", "site", "r4"] as const, CHECKS = ["fee", "phone", "adm", "site"] as const;
const BOOL_LABEL: Record<string, string> = { fee: "فيها مصاريف", phone: "ليها تليفون", adm: "ليها رابط تقديم", site: "ليها موقع رسمي", r4: "تقييم 4 أو أكتر" };
const SORTS: [Sort, string][] = [["rich", "الأكمل بيانات"], ["rating", "الأعلى تقييمًا"], ["fee", "الأقل مصاريف"], ["feeDesc", "الأعلى مصاريف"], ["name", "الاسم"], ["near", "الأقرب ليّ"]];
const PAGE = 24;
const dist = (a: [number, number], b: [number, number]) => { const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const fold = (s: string) => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const noun = (k: string, n: number) => (k === "school" ? (n === 1 ? "مدرسة واحدة" : n === 2 ? "مدرستين" : n <= 10 ? `${n} مدارس` : `${n} مدرسة`) : k === "nursery" ? (n === 1 ? "حضانة واحدة" : n === 2 ? "حضانتين" : n <= 10 ? `${n} حضانات` : `${n} حضانة`) : `${n} جامعة ومعهد`);

// One place against the filters; `skip` leaves one filter out (used for the counts on chips and for "what if you drop this filter").
function match(s: CardSchool, f: F, q: string, skip?: keyof F) {
  const on = (k: keyof F) => k !== skip && !!f[k];
  return s.kind === f.kind && (!on("type") || s.type === f.type) && (!on("city") || s.city === f.city) && (!on("area") || s.area === f.area) && (!on("stage") || s.stages.includes(f.stage)) && (!on("curr") || s.curricula.includes(f.curr))
    && (!on("gender") || s.gender === f.gender) && (!on("budget") || inBudget(s.fee, f.budget)) && (!on("fee") || !!s.fee) && (!on("phone") || !!s.phone) && (!on("adm") || !!s.adm) && (!on("site") || !!s.website) && (!on("r4") || (!!s.rating && s.rating.value >= 4))
    && (skip === "q" || !q || fold(`${s.nameAr || ""} ${s.nameEn || ""}`).includes(q));
}
const NONE: CardSchool[] = [];
// `coverage` is what "everywhere" is called in the heading ("القاهرة الكبرى", or "القاهرة" while only Cairo has data).
export default function Results({ areas, cities, coverage }: { areas: AreaOpt[]; cities: CityOpt[]; coverage: string }) {
  const { cards, names, error, retry } = useCards(), schools = cards || NONE, loading = !cards;
  const [f, setF] = useState<F>(EMPTY);
  const [sort, setSort] = useState<Sort>("rich");
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [geoErr, setGeoErr] = useState(""); const [n, setN] = useState(PAGE); const [ready, setReady] = useState(false); const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null), openRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search), x: F = { ...EMPTY, kind: p.get("kind") && KINDS[p.get("kind")!] ? p.get("kind")! : "school" };
    for (const k of STR) x[k] = p.get(k) || ""; for (const k of BOOL) x[k] = p.get(k) === "1";
    // The area is the more specific choice: a city that does not exist or does not contain the chosen area is dropped.
    { const a = areas.find((y) => y.slug === x.area); if (!cities.some((c) => c.slug === x.city) || (a && a.city !== x.city)) x.city = ""; }
    setF(x); const s = p.get("sort") as Sort; if (s && s !== "near" && SORTS.some(([k]) => k === s)) setSort(s); setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams(); p.set("kind", f.kind);
    for (const k of STR) if (f[k]) p.set(k, f[k]); for (const k of BOOL) if (f[k]) p.set(k, "1"); if (sort !== "rich" && sort !== "near") p.set("sort", sort);
    window.history.replaceState(null, "", `?${p}`); try { sessionStorage.setItem("etqabal.results", `?${p}`); } catch {}
  }, [f, sort, ready]);
  useEffect(() => setN(PAGE), [f, sort]);
  // Phone filter sheet: lock the page behind it, close on Escape, move focus in and back out.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden"; closeRef.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); openRef.current?.focus(); };
  }, [open]);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }));
  // Choosing a city limits the area list to it, so an area of another city is cleared.
  const setCity = (c: string) => setF((x) => ({ ...x, city: c, area: c && areas.find((a) => a.slug === x.area)?.city !== c ? "" : x.area }));
  const tog = (k: "type" | "stage" | "curr" | "gender" | "budget", v: string) => setF((x) => ({ ...x, [k]: x[k] === v ? "" : v }));
  const q = fold(f.q.trim());
  const list = useMemo(() => {
    const r = schools.filter((s) => match(s, f, q));
    const nm = (s: CardSchool) => s.nameAr || s.nameEn || "";
    // Fees: comparable (EGP) first, then other currencies, then places with no published fees. Nothing is dropped.
    const feeKey = (s: CardSchool, dir: 1 | -1) => (!s.fee ? Infinity : s.fee.cur !== "EGP" ? 1e12 : dir * (dir === 1 ? s.fee.min : s.fee.max));
    if (sort === "near" && pos) r.sort((a, b) => (a.lat == null ? Infinity : dist(pos, [a.lat, a.lng!])) - (b.lat == null ? Infinity : dist(pos, [b.lat, b.lng!])));
    else if (sort === "fee") r.sort((a, b) => feeKey(a, 1) - feeKey(b, 1));
    else if (sort === "feeDesc") r.sort((a, b) => feeKey(a, -1) - feeKey(b, -1));
    else if (sort === "rating") r.sort((a, b) => byRating(a, b) || b.score - a.score);
    else if (sort === "name") r.sort((a, b) => nm(a).localeCompare(nm(b), "ar"));
    else r.sort((a, b) => b.score - a.score);
    return r;
  }, [schools, f, q, sort, pos]);
  const inKind = useMemo(() => schools.filter((s) => s.kind === f.kind), [schools, f.kind]);
  const count = (skip: keyof F, test: (s: CardSchool) => boolean) => inKind.reduce((a, s) => a + (match(s, f, q, skip) && test(s) ? 1 : 0), 0);
  const currs = useMemo(() => Object.keys(CURR).filter((c) => inKind.some((s) => s.curricula.includes(c))), [inKind]);
  const types = useMemo(() => f.kind !== "school" ? [] : Object.keys(TYPE).filter((t) => inKind.some((s) => s.type === t)), [inKind, f.kind]);
  const hasGender = useMemo(() => inKind.some((s) => s.gender), [inKind]);
  const rated = useMemo(() => inKind.filter((s) => s.rating).length, [inKind]);
  const hasStages = useMemo(() => inKind.some((s) => s.stages.length), [inKind]);
  const near = () => {
    if (pos) return setSort("near");
    if (!navigator.geolocation) return setGeoErr("المتصفح مش بيدعم تحديد المكان.");
    navigator.geolocation.getCurrentPosition((p) => { setPos([p.coords.latitude, p.coords.longitude]); setSort("near"); setGeoErr(""); }, () => setGeoErr("ما قدرناش نحدد مكانك. اسمح للمتصفح بالوصول للموقع وجرّب تاني."));
  };
  // Places known only by name: offered after the results, when no filter that needs data is on.
  const plain = !f.type && !f.stage && !f.curr && !f.gender && !f.budget && !BOOL.some((k) => f[k]);
  const others = useMemo(() => (plain ? names.filter((x) => x.kind === f.kind && (!f.area || x.area === f.area) && (!f.city || areas.find((a) => a.slug === x.area)?.city === f.city) && (!q || fold(x.name).includes(q))) : []), [names, plain, f.kind, f.area, f.city, q, areas]);
  const [more, setMore] = useState(60);
  const pickSort = (s: Sort) => (s === "near" ? near() : setSort(s));
  const areaName = areas.find((a) => a.slug === f.area)?.nameAr, cityName = cities.find((c) => c.slug === f.city)?.nameAr;
  const label: Record<string, (v: string) => string> = { type: (v) => TYPE[v] || v, city: () => `محافظة ${cityName || f.city}`, area: () => areaName || f.area, stage: (v) => STAGE[v] || v, curr: (v) => CURR[v] || v, gender: (v) => GENDER[v] || v, budget: (v) => `مصاريف ${BUDGETS.find((b) => b[0] === v)?.[1] || v}`, q: (v) => `الاسم: ${v}` };
  const active: [keyof F, string][] = [...STR.filter((k) => f[k]).map((k) => [k, label[k](f[k])] as [keyof F, string]), ...BOOL.filter((k) => f[k]).map((k) => [k, BOOL_LABEL[k]] as [keyof F, string])];
  const clearOne = (k: keyof F) => setF((x) => ({ ...x, [k]: typeof x[k] === "boolean" ? false : "" }));
  const clearAll = () => setF((x) => ({ ...EMPTY, kind: x.kind }));
  // Empty result: which single filter, if dropped, brings results back (biggest first).
  const relax = list.length || loading ? [] : active.map(([k, l]) => [k, l, inKind.reduce((a, s) => a + (match(s, f, q, k) ? 1 : 0), 0)] as const).filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 4);
  const chip = (k: "type" | "stage" | "curr" | "gender" | "budget", v: string, text: string, c?: number) => <button type="button" key={v} className="chip" aria-pressed={f[k] === v} onClick={() => tog(k, v)}>{text}{c != null ? <span className="n">{c}</span> : null}</button>;
  return (
    <>
      <section className="band band-results"><div className="wrap">
        <h1>{loading ? KINDS[f.kind] : noun(f.kind, list.length)} في {areaName || cityName || coverage}</h1>
        <div className="ktabs" role="group" aria-label="القسم">{Object.entries(KINDS).map(([k, t]) => <button type="button" key={k} aria-pressed={f.kind === k} onClick={() => setF((x) => ({ ...x, kind: k, type: "", stage: "", curr: "", gender: "" }))}><Mark name={k} size={26} />{t}</button>)}</div>
      </div></section>
      <div className="wrap results">
        {open ? <button type="button" className="sheet-back" aria-label="اقفل الفلاتر" onClick={() => setOpen(false)} /> : null}
        <aside className={`filters${open ? " open" : ""}`} aria-label="الفلاتر" id="filters">
          <div className="sheet-head"><b>الفلاتر{active.length ? ` (${active.length})` : ""}</b>{active.length ? <button type="button" className="link" onClick={clearAll}>امسح الكل</button> : null}<button type="button" className="sheet-x" ref={closeRef} onClick={() => setOpen(false)} aria-label="اقفل الفلاتر">×</button></div>
          <div className="sheet-body">
            <label className="field"><span>اسم المكان</span><input type="search" value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="اكتب جزء من الاسم" /></label>
            {cities.length > 1 ? <label className="field"><span>المحافظة</span><select value={f.city} onChange={(e) => setCity(e.target.value)}><option value="">الكل ({coverage})</option>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.nameAr}</option>)}</select></label> : null}
            <label className="field"><span>المنطقة</span><select value={f.area} onChange={(e) => set("area", e.target.value)}><option value="">{cityName ? `كل مناطق ${cityName}` : "كل المناطق"}</option><AreaOptions areas={areas} cities={cities} city={f.city} /></select></label>
            <fieldset><legend>المصاريف في السنة <small>(بتبدأ من)</small></legend><div className="chips">{BUDGETS.map(([k, t]) => chip("budget", k, t, count("budget", (s) => inBudget(s.fee, k))))}</div></fieldset>
            {f.kind === "school" && hasStages ? <fieldset><legend>المرحلة</legend><div className="chips">{["kg", "primary", "prep", "secondary"].map((k) => chip("stage", k, STAGE[k]))}</div></fieldset> : null}
            {currs.length ? <fieldset><legend>المنهج</legend><div className="chips">{currs.map((k) => chip("curr", k, CURR[k]))}</div></fieldset> : null}
            {hasGender ? <fieldset><legend>بنين / بنات</legend><div className="chips">{Object.entries(GENDER).map(([k, t]) => chip("gender", k, t))}</div></fieldset> : null}
            <fieldset><legend>التقييم</legend><div className="chips"><button type="button" className="chip" aria-pressed={f.r4} disabled={!rated && !f.r4} onClick={() => set("r4", !f.r4)}>تقييم 4 أو أكتر<span className="n">{count("r4", (s) => !!s.rating && s.rating.value >= 4)}</span></button></div><p className="hint">{rated ? "تقييم من مصدر خارجي، واسم المصدر مكتوب على كل كارت." : "لسه مفيش أماكن في القسم ده ليها تقييم من مصدر خارجي عندنا."}</p></fieldset>
            <fieldset><legend>البيانات المتاحة</legend>{CHECKS.map((k) => <label key={k} className="check"><input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} />{BOOL_LABEL[k]}</label>)}</fieldset>
          </div>
          <div className="sheet-foot"><button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>{loading ? "اعرض النتائج" : `اعرض ${noun(f.kind, list.length)}`}</button></div>
        </aside>
        <div className="results-main">
          {types.length ? <div className="quick" role="group" aria-label="نوع التعليم"><button type="button" className="chip" aria-pressed={!f.type} onClick={() => set("type", "")}>كل الأنواع</button>{types.map((k) => chip("type", k, TYPE[k], count("type", (s) => s.type === k)))}</div> : null}
          <div className="toolbar">
            <button type="button" className="btn btn-sm filters-open" ref={openRef} onClick={() => setOpen(true)} aria-expanded={open} aria-controls="filters">
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>الفلاتر{active.length ? <span className="badge">{active.length}</span> : null}
            </button>
            <p className="count" role="status" aria-live="polite">{loading ? (error ? "" : "بنحمّل البيانات…") : <><b>{list.length}</b> نتيجة</>}</p>
            <label className="sort"><span>رتّب بـ</span><select value={sort} onChange={(e) => pickSort(e.target.value as Sort)}>{SORTS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          </div>
          {active.length ? <div className="active" aria-label="الفلاتر المختارة">{active.map(([k, l]) => <button type="button" key={k} className="chip chip-x" onClick={() => clearOne(k)} aria-label={`شيل فلتر ${l}`}>{l}<span aria-hidden="true">×</span></button>)}<button type="button" className="link" onClick={clearAll}>امسح الكل</button></div> : null}
          {geoErr ? <p className="hint" role="alert">{geoErr}</p> : null}
          {sort === "fee" || sort === "feeDesc" ? <p className="hint">الأماكن اللي مصاريفها مش منشورة بتيجي في الآخر.</p> : null}
          {sort === "rating" ? <p className="hint">{list.some((s) => s.rating && s.rating.count >= RATING_MIN) ? `التقييم من مصادر خارجية مكتوبة على كل كارت. الأماكن اللي مالهاش تقييم أو ليها أقل من ${RATING_MIN} تقييمات بتيجي في الآخر.` : "مفيش في النتايج دي أماكن ليها تقييم خارجي كفاية للترتيب، فالترتيب بالأكمل بيانات."}</p> : null}
          {sort === "near" && pos ? <p className="hint">الأماكن اللي مالهاش موقع على الخريطة عندنا بتيجي في الآخر.</p> : null}
          {loading ? (error ? <div className="empty" role="alert"><b>ما قدرناش نحمّل البيانات</b><span>اتأكد من الاتصال بالإنترنت وجرّب تاني.</span><button type="button" className="btn btn-primary btn-sm" onClick={retry}>جرّب تاني</button></div> : <div className="grid" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="card skel" />)}</div>)
            : list.length ? <div className="grid">{list.slice(0, n).map((s) => <SchoolCard key={s.slug} s={s} distance={sort === "near" && pos && s.lat != null ? dist(pos, [s.lat, s.lng!]) : undefined} />)}</div>
            : <div className="empty"><b>مفيش نتائج بالاختيارات دي كلها مع بعض</b>
              {relax.length ? <><span>أقرب حاجة ليها، لو شلت فلتر واحد:</span><div className="chips">{relax.map(([k, l, c]) => <button type="button" key={k} className="chip" onClick={() => clearOne(k)}>من غير «{l}» <span className="n">{c}</span></button>)}</div></> : <span>مفيش فلتر واحد لو اتشال هيجيب نتائج، جرّب تبدأ من الأول.</span>}
              {active.length ? <button type="button" className="btn btn-primary btn-sm" onClick={clearAll}>امسح كل الفلاتر</button> : null}
              <span className="hint">بعض الأماكن نوعها أو مصاريفها لسه مش موثّقة عندنا، فمش بتظهر لما تفلتر بيهم.</span></div>}
          {list.length > n ? <button type="button" className="btn more" onClick={() => setN(n + PAGE)}>اعرض أكتر ({list.length - n} باقي)</button> : list.length > PAGE ? null : null}
          {others.length ? <details className="others" open={!list.length || !!q}><summary>{f.kind === "nursery" ? "حضانات" : "أماكن"} تانية نعرف اسمها ومنطقتها بس ({others.length})</summary><p className="hint">مالقيناش ليها رقم أو عنوان منشور. الرابط بيدوّر عليها في خرائط جوجل.</p><ul>{others.slice(0, more).map((x, i) => <li key={i}><span><b>{x.name}</b><small>{areas.find((a) => a.slug === x.area)?.nameAr}</small></span><a href={mapsSearch(x.name, areas.find((a) => a.slug === x.area)?.nameAr)} target="_blank" rel="noopener"><Icon name="pin" size={17} />دوّر عليها</a></li>)}</ul>{others.length > more ? <button type="button" className="btn btn-sm" onClick={() => setMore(more + 120)}>اعرض أكتر</button> : null}</details> : null}
        </div>
      </div>
    </>
  );
}
