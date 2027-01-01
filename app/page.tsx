import Link from "next/link";
import SearchConsole from "@/components/SearchConsole";
import { cards } from "@/components/cards";
import { Lens, SchoolCard, Stamp } from "@/components/ui";
import { COVERAGE, areas, cities, stats } from "@/lib/data";
import { BUDGETS, TYPE, WAVE1, inBudget, monthAr } from "@/lib/labels";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export default function Home() {
  const count = (k: string) => cards.filter((s) => s.kind === k).length;
  const sch = cards.filter((s) => s.kind === "school");
  const w1 = cards.filter((s) => WAVE1.includes(s.area) && s.kind === "school");
  const w1Names = "التجمع والرحاب ومدينتي والشروق";
  const complete = [...w1].filter((s) => s.fee).sort((a, b) => b.score - a.score).slice(0, 8);
  const cheap = w1.filter((s) => s.fee?.cur === "EGP" && (s.type === "private" || s.type === "lang")).sort((a, b) => a.fee!.min - b.fee!.min).slice(0, 8);
  const kinds = [
    ["المدارس", count("school"), "مدرسة", "/schools/?kind=school", "حكومي، لغات، خاص، دولي وأزهري"],
    ["الحضانات", count("nursery"), "حضانة", "/schools/?kind=nursery", "حضانات ورياض أطفال"],
    ["الجامعات", count("higher"), "جامعة ومعهد", "/schools/?kind=higher", "لو بتدوّر لنفسك"],
  ] as const;
  const types = Object.entries(TYPE).map(([k, t]) => [k, t, sch.filter((s) => s.type === k).length] as const).filter((x) => x[2]);
  const budgets = BUDGETS.map(([k, t]) => [k, t, sch.filter((s) => inBudget(s.fee, k)).length] as const).filter((x) => x[2]);
  const withFee = sch.filter((s) => s.fee).length;
  const live = areas.filter((a) => stats.perArea[a.slug]);
  // Ways into the other governorates: their biggest areas (the "other districts" area is reached from the areas page).
  const topAreas = (city: string) => live.filter((a) => a.city === city && !/^other-/.test(a.slug)).sort((x, y) => stats.perArea[y.slug] - stats.perArea[x.slug]).slice(0, 6);
  return (
    <>
      <section className="hero">
        <Lens size={300} className="hero-lens" />
        <div className="wrap hero-grid"><div>
          <span className="pill">حضانات · مدارس · جامعات</span>
          <h1>اختار المكان الصح، <mark>بمعلومة موثّقة</mark></h1>
          <p>لابنك أو لنفسك: المصاريف، النوع، المراحل، المكان وطرق التواصل، وكل معلومة عليها مصدرها وتاريخها.</p>
        </div><div className="hero-photos" aria-hidden="true"><img src={`${base}/photos/class-color.jpg`} alt="" /><img src={`${base}/photos/play-b.jpg`} alt="" /><img src={`${base}/photos/library-b.jpg`} alt="" /></div>
        </div>
      </section>
      <div className="wrap lift"><SearchConsole areas={live.map((a) => ({ slug: a.slug, nameAr: a.nameAr, city: a.city, count: stats.perArea[a.slug] }))} cities={cities} /></div>
      <section className="wrap section">
        <div className="kinds">
          {kinds.map(([t, n, unit, h, d]) => <Link key={h} href={h} className="tile"><b>{t}</b><span className="big">{n} <small>{unit}</small></span><span>{d}</span></Link>)}
        </div>
      </section>
      <section className="wrap section">
        <h2>تصفّح المدارس</h2>
        <div className="panel">
          {cities.length > 1 ? <div><h3>حسب المحافظة</h3><div className="pills">{cities.map((c) => <Link key={c.slug} href={`/schools/?kind=school&city=${c.slug}`} className="area-pill">{c.nameAr}<b>{sch.filter((s) => s.city === c.slug).length}</b></Link>)}</div></div> : null}
          <div><h3>حسب النوع</h3><div className="pills">{types.map(([k, t, n]) => <Link key={k} href={`/schools/?kind=school&type=${k}`} className="area-pill">{t}<b>{n}</b></Link>)}</div></div>
          {budgets.length ? <div><h3>حسب المصاريف في السنة</h3><div className="pills">{budgets.map(([k, t, n]) => <Link key={k} href={`/schools/?kind=school&budget=${k}`} className="area-pill">{t}<b>{n}</b></Link>)}</div></div> : null}
          <p className="sub">النوع معروف عندنا لـ {types.reduce((a, x) => a + x[2], 0)} مدرسة والمصاريف منشورة لـ {withFee}، من {sch.length}. الباقي لسه مش موثّق.</p>
        </div>
      </section>
      {complete.length ? (
        <section className="wrap section">
          <div className="sec-head"><div><h2>مدارس بياناتها أكمل</h2><p className="sub">في {w1Names}: مصاريف، مراحل وتواصل.</p></div><Link href="/schools/?kind=school&area=fifth-settlement&fee=1">شوف الكل</Link></div>
          <div className="rail">{complete.map((s) => <SchoolCard key={s.slug} s={s} />)}</div>
        </section>
      ) : null}
      {cheap.length ? (
        <section className="wrap section">
          <div className="sec-head"><div><h2>أقل مصاريف: خاص ولغات</h2><p className="sub">في {w1Names}، من الأقل، والمصدر مكتوب على كل كارت.</p></div><Link href="/schools/?kind=school&type=lang&sort=fee">شوف الكل</Link></div>
          <div className="rail">{cheap.map((s) => <SchoolCard key={s.slug} s={s} />)}</div>
        </section>
      ) : null}
      <section className="wrap section">
        <div className="sec-head"><div><h2>المناطق</h2><p className="sub">{stats.total} مكان في {live.length} منطقة في {COVERAGE}. آخر تحديث للبيانات {monthAr(stats.built)}.</p></div><Link href="/areas/">كل المناطق ({live.length})</Link></div>
        {cities.length > 1 ? <div className="city-pills">{cities.map((c) => <div key={c.slug}><h3><Link href={`/areas/#city-${c.slug}`}>{c.nameAr}</Link> <small>{c.count} مكان</small></h3><div className="pills">{(c.slug === "cairo" ? areas.filter((a) => a.wave === 1) : topAreas(c.slug)).map((a) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="area-pill">{a.nameAr}<b>{stats.perArea[a.slug] || 0}</b></Link>)}</div></div>)}</div>
          : <div className="pills">{areas.filter((a) => a.wave === 1).map((a) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="area-pill">{a.nameAr}<b>{stats.perArea[a.slug] || 0}</b></Link>)}</div>}
      </section>
      <section className="wrap section">
        <div className="trust">
          <h2>كل معلومة عليها حالتها ومصدرها</h2>
          <ul>
            <li><Stamp status="reviewed" /> <span>راجعها شخص من فريقنا مع المصدر.</span></li>
            <li><Stamp status="auto" /> <span>اتجمعت آليًا من مصدر عام مكتوب جنبها.</span></li>
            <li><Stamp status="stale" /> <span>ناقصة أو قديمة، ومش بنكمّلها من عندنا.</span></li>
          </ul>
          <Link href="/about/">إزاي بنوثّق البيانات</Link>
        </div>
      </section>
    </>
  );
}
