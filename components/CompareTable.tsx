"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { School } from "@/lib/types";
import { CURR, GENDER, KIND, STAGE, TYPE, egp, title } from "@/lib/labels";
import { Mono, Stamp } from "./ui";
import { readList, writeList } from "./CompareButton";

export default function CompareTable({ schools, areaNames }: { schools: School[]; areaNames: Record<string, string> }) {
  const [list, setList] = useState<string[] | null>(null);
  useEffect(() => { const p = new URLSearchParams(window.location.search).get("s"); setList(p ? p.split(",").slice(0, 3) : readList()); }, []);
  if (list === null) return <p className="hint">بنحمّل المقارنة…</p>;
  const items = list.map((sl) => schools.find((s) => s.slug === sl)).filter(Boolean) as School[];
  const remove = (sl: string) => { const l = list.filter((x) => x !== sl); writeList(l); setList(l); };
  if (!items.length) return <div className="empty"><b>لسه ما اخترتش أماكن للمقارنة</b><span>افتح صفحة أي مدرسة أو حضانة واضغط "ضيفها للمقارنة". تقدر تقارن لحد 3.</span><Link className="btn btn-primary" href="/schools/">ابدأ البحث</Link></div>;
  const none = <span className="na">غير متوفر</span>;
  const rows: [string, (s: School) => React.ReactNode][] = [
    ["النوع", (s) => (s.type ? TYPE[s.type] : KIND[s.kind])],
    ["المنطقة", (s) => areaNames[s.area]],
    ["المراحل", (s) => (s.grades ? `${s.grades.from} إلى ${s.grades.to}` : s.stages.length ? s.stages.map((x) => STAGE[x]).join("، ") : none)],
    ["المناهج", (s) => (s.curricula.length ? s.curricula.map((c) => CURR[c] || c).join("، ") : none)],
    ["بنين / بنات", (s) => (s.gender ? GENDER[s.gender] : none)],
    ["المصاريف", (s) => (s.fees.length ? `من ${egp(Math.min(...s.fees.map((f) => f.amount)), s.fees[0].currency)} (${s.fees[0].year})` : s.feeRange ? `${s.feeRange.min.toLocaleString("en-US")} – ${egp(s.feeRange.max)} (حسب ${s.feeRange.source})` : none)],
    ["التقديم", (s) => (s.admission?.url ? <a href={s.admission.url}>رابط التقديم</a> : none)],
    ["تليفون", (s) => (s.phones.length ? <span dir="ltr">{s.phones[0]}</span> : none)],
    ["الموقع الرسمي", (s) => (s.website ? <a href={s.website} dir="ltr">{new URL(s.website).hostname.replace("www.", "")}</a> : none)],
    ["حالة البيانات", (s) => <Stamp status={s.status} date={s.checked} />],
  ];
  return (
    <div className="table-scroll">
      <table className="compare">
        <thead><tr><th scope="col">البند</th>{items.map((s) => <th scope="col" key={s.slug}><div className="cmp-head"><Mono s={s} size={44} /><Link href={`/schools/${s.slug}/`}>{title(s)}</Link><button className="link" onClick={() => remove(s.slug)}>شيلها</button></div></th>)}</tr></thead>
        <tbody>{rows.map(([l, fn]) => <tr key={l}><th scope="row">{l}</th>{items.map((s) => <td key={s.slug}>{fn(s)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
