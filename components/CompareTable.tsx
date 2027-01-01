"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CURR, GENDER, KIND, TYPE, areaLabel, feeShort, fmtRating, ratingCount, telHref, title, type CardSchool } from "@/lib/labels";
import { Mono, Stamp } from "./ui";
import { Star } from "./Stars";
import { MAX, useCompare, writeList } from "./compare";
import { useCards } from "./useCards";

export default function CompareTable() {
  const { cards: schools, error, retry } = useCards();
  const { list, toggle } = useCompare();
  const [ready, setReady] = useState(false); const [copied, setCopied] = useState(false);
  // A shared link (?s=a,b,c) replaces the saved list once, then the list is the single source.
  useEffect(() => { if (!schools) return; const p = new URLSearchParams(window.location.search).get("s"); if (p) writeList(p.split(",").filter((x) => schools.some((s) => s.slug === x)).slice(0, MAX)); setReady(true); }, [schools]);
  if (error && !schools) return <div className="empty" role="alert"><b>ما قدرناش نحمّل البيانات</b><span>اتأكد من الاتصال بالإنترنت وجرّب تاني.</span><button type="button" className="btn btn-primary btn-sm" onClick={retry}>جرّب تاني</button></div>;
  if (!ready || !schools) return <p className="hint">بنحمّل المقارنة…</p>;
  const items = list.map((sl) => schools.find((s) => s.slug === sl)).filter(Boolean) as CardSchool[];
  if (!items.length) return <div className="empty"><b>لسه ما اخترتش أماكن للمقارنة</b><span>علّم على "قارن" في كارت أي مدرسة أو حضانة. تقدر تقارن لحد {MAX}.</span><Link className="btn btn-primary" href="/schools/">ابدأ البحث</Link></div>;
  const none = <span className="na">غير متوفر</span>;
  const egpMins = items.filter((s) => s.fee?.cur === "EGP").map((s) => s.fee!.min), low = egpMins.length > 1 ? Math.min(...egpMins) : null;
  const rows: [string, (s: CardSchool) => React.ReactNode][] = [
    ["المصاريف في السنة", (s) => (s.fee ? <><b className="cmp-fee">{feeShort(s.fee)}</b>{low != null && s.fee.cur === "EGP" && s.fee.min === low ? <span className="tag tag-brand">بتبدأ من الأقل</span> : null}<small>حسب {s.fee.src}{s.fee.year ? ` · ${s.fee.year}` : ""}</small></> : none)],
    ["التقييم (مصدر خارجي)", (s) => (s.rating ? <><b className="cmp-rate"><Star size={15} />{fmtRating(s.rating.value)} <span>من 5</span></b><small>{ratingCount(s.rating.count)} على {s.rating.url ? <a href={s.rating.url} rel="noopener">{s.rating.source}</a> : s.rating.source}</small></> : none)],
    ["المراحل", (s) => s.stagesText || none],
    ["المناهج", (s) => (s.curricula.length ? s.curricula.map((c) => CURR[c] || c).join("، ") : none)],
    ["النوع", (s) => (s.type ? TYPE[s.type] : s.kind === "school" ? none : KIND[s.kind])],
    ["بنين / بنات", (s) => (s.gender ? GENDER[s.gender] : none)],
    ["المنطقة", (s) => areaLabel(s.area)],
    ["التقديم", (s) => (s.adm ? <a href={s.adm}>رابط التقديم</a> : none)],
    ["تليفون", (s) => (s.phone ? <a href={telHref(s.phone)} dir="ltr">{s.phone}</a> : none)],
    ["الموقع الرسمي", (s) => { let h = ""; try { h = s.website ? new URL(s.website).hostname.replace("www.", "") : ""; } catch {} return h ? <a href={s.website!} dir="ltr">{h}</a> : none; }],
    ["حالة البيانات", (s) => <Stamp status={s.status} date={s.checked} />],
  ];
  const share = async () => { const u = `${window.location.origin}${window.location.pathname}?s=${list.join(",")}`; try { await navigator.clipboard.writeText(u); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt("انسخ الرابط", u); } };
  return (
    <>
      <div className="cmp-bar">
        <p className="count"><b>{items.length}</b> من {MAX}</p>
        {items.length < MAX ? <Link className="btn btn-sm" href="/schools/">ضيف مكان كمان</Link> : null}
        <button type="button" className="btn btn-sm" onClick={share}>{copied ? "الرابط اتنسخ" : "انسخ رابط المقارنة"}</button>
        <span role="status" className="skip">{copied ? "الرابط اتنسخ" : ""}</span>
      </div>
      {items.length === 1 ? <p className="hint">اختار مكان كمان علشان تقارن بينهم.</p> : null}
      <table className="compare" style={{ ["--n" as string]: items.length }}>
        <thead><tr><th scope="col" className="corner">البند</th>{items.map((s) => <th scope="col" key={s.slug}><div className="cmp-head"><Mono s={s} size={44} /><Link href={`/schools/${s.slug}/`}>{title(s)}</Link><button type="button" className="link" onClick={() => toggle(s.slug)} aria-label={`شيل ${title(s)} من المقارنة`}>شيلها</button></div></th>)}</tr></thead>
        <tbody>{rows.map(([l, fn]) => <tr key={l}><th scope="row">{l}</th>{items.map((s) => <td key={s.slug}>{fn(s)}</td>)}</tr>)}</tbody>
      </table>
    </>
  );
}
