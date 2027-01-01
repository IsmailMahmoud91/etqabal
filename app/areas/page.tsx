import type { Metadata } from "next";
import Link from "next/link";
import { COVERAGE, areas, cities, schools, stats } from "@/lib/data";
import { feeOf } from "@/lib/labels";
import type { Area } from "@/lib/types";
export const metadata: Metadata = { title: "المناطق" };
const WAVES = ["القاهرة الجديدة والشروق (بنركّز عليها الأول)", "مناطق المرحلة التانية", "مناطق المرحلة التالتة", "باقي أحياء القاهرة"];
export default function Page() {
  const n = (a: string, k: string) => schools.filter((s) => s.area === a && s.kind === k).length;
  const tile = (a: Area) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="tile"><b>{a.nameAr}</b><span className="big">{n(a.slug, "school")} مدرسة</span><span>{n(a.slug, "nursery")} حضانة · {n(a.slug, "higher")} جامعة ومعهد</span><span>{schools.filter((s) => s.area === a.slug && feeOf(s)).length} مكان مصاريفه منشورة</span></Link>;
  // Cairo keeps its hand-made groups; the other governorates list the source's districts, biggest first.
  const cairo = (H: "h2" | "h3") => [1, 2, 3, 4].map((w) => <section key={w}><H>{WAVES[w - 1]}</H><div className="bento">{areas.filter((a) => a.city === "cairo" && a.wave === w).map(tile)}</div></section>);
  const many = cities.length > 1, live = areas.filter((a) => stats.perArea[a.slug]);
  return (<><section className="band"><div className="wrap"><h1>المناطق</h1><p>{live.length} منطقة في {COVERAGE}. {many ? `مقسّمة حسب المحافظة: ${cities.map((c) => c.nameAr).join("، ")}.` : "بنبدأ بالقاهرة الجديدة والشروق، وبعدين باقي المناطق."}</p>
    {many ? <div className="tags on-dark">{cities.map((c) => <a className="tag" key={c.slug} href={`#city-${c.slug}`}>{c.nameAr} · {c.count}</a>)}</div> : null}</div></section>
    <div className="wrap section">{!many ? cairo("h2") : cities.map((c) => <section key={c.slug} id={`city-${c.slug}`} className="city-group">
      <div className="sec-head"><div><h2>{c.nameAr}</h2><p className="sub">{c.count} مكان في {live.filter((a) => a.city === c.slug).length} منطقة.</p></div><Link className="btn btn-sm" href={`/schools/?kind=school&city=${c.slug}`}>ابحث في {c.nameAr}</Link></div>
      {c.slug === "cairo" ? cairo("h3") : <div className="bento">{live.filter((a) => a.city === c.slug).sort((x, y) => Number(/^other-/.test(x.slug)) - Number(/^other-/.test(y.slug)) || (stats.perArea[y.slug] || 0) - (stats.perArea[x.slug] || 0)).map(tile)}</div>}
    </section>)}</div></>);
}
