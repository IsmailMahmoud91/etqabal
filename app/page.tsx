import Link from "next/link";
import SearchConsole from "@/components/SearchConsole";
import { Lens, SchoolCard, Stamp } from "@/components/ui";
import { areas, schools, stats } from "@/lib/data";
import { monthAr } from "@/lib/labels";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export default function Home() {
  const count = (k: string) => schools.filter((s) => s.kind === k).length;
  const featured = schools.filter((s) => s.curated).slice(0, 6);
  const entries = [
    ["المدارس", `${count("school")} مدرسة`, "/schools/?kind=school", "حكومي، لغات، خاص، دولي وأزهري"],
    ["الحضانات", `${count("nursery")} حضانة`, "/schools/?kind=nursery", "حضانات ورياض أطفال"],
    ["الجامعات والمعاهد", `${count("higher")} مكان`, "/schools/?kind=higher", "لو بتدوّر لنفسك"],
    ["قارن", "لحد 3 أماكن", "/compare/", "جنب بعض في جدول واحد"],
  ];
  return (
    <>
      <section className="hero">
        <Lens size={300} className="hero-lens" />
        <div className="wrap hero-grid"><div>
          <span className="pill">حضانات · مدارس · جامعات</span>
          <h1>اختار المكان الصح، <mark>بمعلومة موثّقة</mark></h1>
          <p>لابنك أو لنفسك: النوع، المراحل، المكان وطرق التواصل، وكل معلومة عليها مصدرها وتاريخها.</p>
        </div><div className="hero-photos" aria-hidden="true"><img src={`${base}/photos/class-color.jpg`} alt="" /><img src={`${base}/photos/play-b.jpg`} alt="" /><img src={`${base}/photos/library-b.jpg`} alt="" /></div>
        </div>
      </section>
      <div className="wrap lift"><SearchConsole areas={areas.map((a) => ({ slug: a.slug, nameAr: a.nameAr, count: stats.perArea[a.slug] || 0 }))} /></div>
      <section className="wrap section">
        <div className="bento">
          {entries.map(([t, n, h, d]) => <Link key={h} href={h} className="tile"><b>{t}</b><span className="big">{n}</span><span>{d}</span></Link>)}
        </div>
      </section>
      <section className="wrap section">
        <h2>المناطق</h2>
        <p className="sub">{stats.total} مكان في {areas.length} منطقة في القاهرة. آخر تحديث للبيانات {monthAr(stats.built)}.</p>
        <div className="pills">{areas.map((a) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="area-pill">{a.nameAr}<b>{stats.perArea[a.slug] || 0}</b></Link>)}</div>
      </section>
      {featured.length ? (
        <section className="wrap section">
          <h2>أماكن بتفاصيل أكتر</h2>
          <p className="sub">جمعنا لها بيانات من موقعها الرسمي فوق بيانات الخريطة.</p>
          <div className="grid">{featured.map((s) => <SchoolCard key={s.slug} s={s} />)}</div>
        </section>
      ) : null}
      <section className="wrap section">
        <div className="trust">
          <h2>كل معلومة ليها حالة</h2>
          <ul>
            <li><Stamp status="reviewed" /> <span>شخص من فريقنا راجعها مع المصدر.</span></li>
            <li><Stamp status="auto" /> <span>اتجمعت آليًا من مصدر عام ومكتوب جنبها المصدر والتاريخ.</span></li>
            <li><Stamp status="stale" /> <span>ناقصة أو قديمة، ومش بنكمّلها من عندنا.</span></li>
          </ul>
          <Link href="/about/" className="btn">إزاي بنوثّق البيانات</Link>
        </div>
      </section>
    </>
  );
}
