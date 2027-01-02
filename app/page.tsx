import Link from "next/link";
import SearchConsole from "@/components/SearchConsole";
import CityAreas from "@/components/CityAreas";
import { cards } from "@/components/cards";
import { Icon, SchoolCard } from "@/components/ui";
import { Mark, Scene } from "@/components/Art";
import { COVERAGE, areas, cities, stats } from "@/lib/data";
import { BUDGETS, TYPE, TYPE_HINT, inBudget } from "@/lib/labels";

const n = (x: number) => x.toLocaleString("en-US");
export default function Home() {
  const sch = cards.filter((s) => s.kind === "school");
  const stage = (k: string) => sch.filter((s) => s.stages.includes(k)).length;
  const stages: [string, string, string, string, number][] = [
    ["nursery", "حضانة", "من الرضاعة لـ 4 سنين", "/schools/?kind=nursery", cards.filter((s) => s.kind === "nursery").length],
    ["kg", "رياض أطفال", "KG1 و KG2", "/schools/?kind=school&stage=kg", stage("kg")],
    ["primary", "ابتدائي", "الصف 1 لـ 6", "/schools/?kind=school&stage=primary", stage("primary")],
    ["prep", "إعدادي", "الصف 7 لـ 9", "/schools/?kind=school&stage=prep", stage("prep")],
    ["secondary", "ثانوي", "الصف 10 لـ 12", "/schools/?kind=school&stage=secondary", stage("secondary")],
    ["higher", "جامعة ومعهد", "بعد الثانوية", "/schools/?kind=higher", cards.filter((s) => s.kind === "higher").length],
  ];
  const types = Object.keys(TYPE).map((k) => [k, sch.filter((s) => s.type === k).length] as const).filter((x) => x[1]);
  const budgets = BUDGETS.map(([k, t]) => [k, t, sch.filter((s) => inBudget(s.fee, k)).length] as const).filter((x) => x[2]);
  // Featured: the most complete school of each area in turn, so the row is not one district.
  const seen = new Set<string>();
  const featured = [...sch].filter((s) => s.fee && s.phone && (s.fbPic || s.website)).sort((a, b) => b.score - a.score).filter((s) => !seen.has(s.area) && seen.add(s.area)).slice(0, 8);
  const live = areas.filter((a) => stats.perArea[a.slug]);
  const blocks = cities.map((c) => ({ slug: c.slug, nameAr: c.nameAr, count: c.count, areas: live.filter((a) => a.city === c.slug && !/^other-/.test(a.slug)).map((a) => ({ slug: a.slug, nameAr: a.nameAr, n: stats.perArea[a.slug], w: a.wave === 1 ? 1 : 0 })).sort((x, y) => y.w - x.w || y.n - x.n).slice(0, 15) }));
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-text">
            <h1>لاقي المدرسة المناسبة لابنك، <mark>وقدّم وإنت مطمّن</mark></h1>
            <p>{n(sch.length)} مدرسة و{n(cards.filter((s) => s.kind === "nursery").length)} حضانة في {COVERAGE}. قارن المصاريف والمراحل والمناهج، وكلّم المكان على طول.</p>
          </div>
          <Scene />
        </div>
      </section>
      <div className="wrap lift"><SearchConsole areas={live.map((a) => ({ slug: a.slug, nameAr: a.nameAr, city: a.city }))} cities={cities} /></div>

      <section className="wrap section">
        <h2>ابنك داخل مرحلة إيه؟</h2>
        <ul className="stages">{stages.map(([k, t, d, h, c]) => <li key={k}><Link href={h} className={`stage t-${k}`}><Mark name={k} size={52} /><b>{t}</b><span>{d}</span><small>{n(c)}</small></Link></li>)}</ul>
      </section>

      <section className="wrap section">
        <div className="sec-head"><div><h2>الفرق بين أنواع المدارس</h2><p className="sub">اختار النوع وشوف مدارسه.</p></div></div>
        <ul className="types">{types.map(([k, c]) => <li key={k}><Link href={`/schools/?kind=school&type=${k}`} className={`type t-${k}`}><span className="type-ico"><Mark name={k} size={40} /></span><span className="type-txt"><b>{TYPE[k]}</b><span>{TYPE_HINT[k]}</span></span><small>{n(c)}</small></Link></li>)}</ul>
      </section>

      <section className="wrap section">
        <div className="sec-head"><div><h2>مدارس بياناتها كاملة</h2><p className="sub">مصاريف ومراحل وتليفون، من مناطق مختلفة.</p></div><Link className="btn btn-sm" href="/schools/?kind=school&fee=1&phone=1">شوف الكل</Link></div>
        <div className="rail">{featured.map((s) => <SchoolCard key={s.slug} s={s} />)}</div>
      </section>

      <section className="wrap section">
        <div className="budget">
          <div><h2>ميزانيتك كام في السنة؟</h2><p className="sub">للمدارس اللي مصاريفها معلنة.</p></div>
          <div className="budget-list">{budgets.map(([k, t, c]) => <Link key={k} href={`/schools/?kind=school&budget=${k}&sort=fee`}><b>{t}</b><span>{n(c)} مدرسة</span></Link>)}</div>
        </div>
      </section>

      <section className="wrap section">
        <div className="sec-head"><div><h2>دوّر في منطقتك</h2><p className="sub">{live.length} منطقة في {COVERAGE}.</p></div><Link className="btn btn-sm" href="/areas/">كل المناطق</Link></div>
        <CityAreas cities={blocks} />
      </section>

      <section className="wrap section">
        <h2>إزاي اتقبل بيساعدك</h2>
        <ol className="steps">
          <li><span><Icon name="search" size={26} /></span><b>دوّر وفلتر</b><p>بالمنطقة والمرحلة والنوع والميزانية.</p></li>
          <li><span><Icon name="check" size={26} /></span><b>قارن جنب بعض</b><p>لحد 3 أماكن في جدول واحد.</p></li>
          <li><span><Icon name="call" size={26} /></span><b>كلّمهم على طول</b><p>تليفون وواتساب وعنوان، ومصدر كل معلومة مكتوب.</p></li>
        </ol>
      </section>
    </>
  );
}
