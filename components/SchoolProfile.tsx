"use client";
// A client component on purpose. As a server component its whole rendered tree was written twice more into every school page
// (the inline payload in the HTML and the .txt payload); as a client component only its props are: the record and six packed cards.
// Nothing here may import lib/data (that would put every record into the browser bundle).
import Link from "next/link";
import BackLink from "@/components/BackLink";
import CompareButton from "@/components/CompareButton";
import Tabs from "@/components/Tabs";
import Fees from "@/components/Fees";
import ReviewsPanel from "@/components/Reviews";
import { RatingLine } from "@/components/Stars";
import { Icon, Mono, SchoolCard, Stamp } from "@/components/ui";
import { REPO } from "@/lib/site";
import type { Review, School } from "@/lib/types";
import { CURR, GENDER, KIND, KINDS, SOCIAL, TYPE, feeFull, feeOf, monthAr, ratingOf, stagesText, telHref, title, waNumber, areaLabel, unpack, type PackedCard } from "@/lib/labels";

// The whole profile of one place. Used by the real school pages and by the fictional /demo/ page, so the demo is a true preview.
export default function SchoolProfile({ s, similar: packed, reviews, demo }: { s: School; similar: PackedCard[]; reviews: Review[]; demo?: boolean }) {
  const similar = packed.map(unpack);
  const name = title(s), typeLabel = s.type ? TYPE[s.type] : null, fee = feeOf(s), stages = stagesText(s), wa = waNumber(s.phones), area = demo ? "منطقة تجريبية" : areaLabel(s.area), rating = ratingOf(s);
  const social = Object.entries(s.social || {}).filter(([, v]) => v) as [string, string][];
  const d = 0.006, hasPos = s.lat != null && s.lng != null;
  const fb = s.social?.facebook && /facebook\.com\/[^/?#]+/.test(s.social.facebook) && !/sharer|share\//.test(s.social.facebook) ? s.social.facebook : null;
  const dirHref = hasPos ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}` : s.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${s.address}`)}` : null;
  const na = <span className="na">غير متوفر</span>;
  const place = s.address || (s.district && s.district !== area ? s.district : null);
  const facts: [string, React.ReactNode, boolean?][] = [
    ["المراحل", stages || na],
    ["المناهج", s.curricula.length ? s.curricula.map((c) => CURR[c] || c).join("، ") : na],
    ["النوع", typeLabel ? <>{typeLabel}{s.typeAuto ? <small> (اتحدد آليًا من الاسم)</small> : null}</> : s.kind === "school" ? na : KIND[s.kind]],
    ["بنين / بنات", s.gender ? GENDER[s.gender] : na],
    ["التقديم", s.admission?.url ? <a href={s.admission.url}>صفحة التقديم الرسمية</a> : na],
    ["التليفون", s.phones.length ? <span className="phones">{s.phones.map((p) => <a key={p} href={telHref(p)} dir="ltr">{p}</a>)}</span> : na],
    ["العنوان", place ? <>{place}{s.address ? null : <small> · {area}</small>}</> : <>{area} <small>(العنوان بالتفصيل غير متوفر)</small></>, true],
  ];
  const issue = `${REPO}/issues/new?title=${encodeURIComponent("تصحيح بيانات: " + name)}&body=${encodeURIComponent(`المكان: ${name} (${s.slug})\nالمعلومة الغلط أو الناقصة:\nالمصدر الصحيح (رابط):\n`)}`;
  const missing = [!fee && "المصاريف", !s.grades && !s.stages.length && "المراحل", !s.admission?.url && "رابط التقديم", !s.phones.length && !s.website && "بيانات التواصل", !hasPos && "مكانها على الخريطة"].filter(Boolean) as string[];
  const overview = (<>
    <section className="summary" aria-label="أهم المعلومات">
      <div className="sum-fee">
        <span className="k">المصاريف في السنة</span>
        {fee ? <><b>{feeFull(fee)}</b><span className="src">حسب {fee.src}{fee.year ? ` · سنة ${fee.year}` : ""}{s.feeRange?.updated ? ` · آخر تحديث عندهم ${monthAr(s.feeRange.updated)}` : ""}. اتأكد من المدرسة قبل ما تعتمد على الرقم.</span></>
          : <><b className="na">غير متوفرة</b><span className="src">مفيش مصدر منشور للمصاريف لسه، ومش بنكتب رقم من غير مصدر.</span></>}
      </div>
      <dl className="sum-facts">{facts.map(([k, v, wide]) => <div key={k} className={wide ? "wide" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    {s.admission?.note ? <section className="block"><h2>التقديم</h2><p>{s.admission.note}</p></section> : null}
    {s.about || s.features.length ? <section className="block"><h2>عن المكان</h2>{s.about ? <p>{s.about}</p> : null}{s.features.length ? <p className="note">{s.features.join(" · ")}</p> : null}</section> : null}
  </>);
  const tabs = [{ id: "overview", label: "نظرة عامة", node: overview }];
  if (s.fees.length) tabs.push({ id: "fees", label: "المصاريف", node: <><Fees fees={s.fees} demo={demo} /><p className="note">{demo ? "أرقام تجريبية مش بتاعة مدرسة حقيقية." : <>الأرقام {fee!.src === "موقع المدرسة" ? "من موقع المدرسة الرسمي" : `حسب ${fee!.src}`} ولسه ما راجعناهاش مع المدرسة.</>}</p></> });
  if (hasPos || s.address) tabs.push({ id: "place", label: "المكان", node: (<div className="place">
    {s.address ? <p>{s.address}</p> : null}
    {hasPos ? <iframe className="map" title={`خريطة ${name}`} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${s.lng! - d}%2C${s.lat! - d}%2C${s.lng! + d}%2C${s.lat! + d}&layer=mapnik&marker=${s.lat}%2C${s.lng}`} /> : null}
    <p className="links">{hasPos ? <><a href={dirHref!}>الاتجاهات على Google Maps</a><a href={`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=17/${s.lat}/${s.lng}`}>افتح الخريطة</a><a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${s.lat},${s.lng}`}>شوف الشارع</a></> : <a href={dirHref!}>دوّر على العنوان في Google Maps</a>}</p>
  </div>) });
  if (fb || (s.preview && s.website)) tabs.push({ id: "media", label: "صور وأخبار", node: (<>
    {s.preview && s.website ? <a className="cover" href={s.website}><img src={s.preview} alt={`صورة من موقع ${name} الرسمي`} referrerPolicy="no-referrer" loading="lazy" /><span>الصورة من الموقع الرسمي</span></a> : null}
    {fb ? <><iframe className="fb" title={`صفحة ${name} على Facebook`} loading="lazy" src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(fb)}&tabs=timeline&width=500&height=520&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`} /><p className="note">معروضة مباشرة من صفحة المدرسة الرسمية على Facebook.</p></> : null}
  </>) });
  tabs.push({ id: "reviews", label: `التقييمات${reviews.length ? ` (${reviews.length})` : ""}`, node: <ReviewsPanel slug={s.slug} name={name} external={rating} initial={reviews} demo={demo} /> });
  const acts = !!(s.phones.length || wa || s.website || fb || dirHref) || !demo;
  return (
    <>
      <section className="band school-hero"><div className="wrap">
        <nav className="crumbs" aria-label="المسار">{demo ? <><Link href="/">الرئيسية</Link><span aria-hidden="true">·</span><Link href="/about/">إزاي بنوثّق البيانات</Link></> : <><BackLink fallback={`/schools/?kind=${s.kind}&area=${s.area}`} label={`${KINDS[s.kind]} في ${area}`} /><span aria-hidden="true">·</span><Link href={`/areas/${s.area}/`}>{area}</Link></>}</nav>
        <div className="head">
          <Mono s={s} size={64} />
          <div>
            <h1>{name}</h1>
            {s.nameAr && s.nameEn ? <p className="en" dir="ltr">{s.nameEn}</p> : null}
            <p className="meta">{[typeLabel || KIND[s.kind], s.gender ? GENDER[s.gender] : null, area].filter(Boolean).join(" · ")}</p>
            {rating ? <a className="rate-link" href="#reviews" aria-label={`التقييم ${rating.value} من 5 حسب ${rating.source}. افتح التقييمات`}><RatingLine r={rating} full /></a> : null}
          </div>
        </div>
      </div></section>
      <div className="wrap school">
        {acts ? <nav className="actions" aria-label="التواصل">
          {s.phones.length ? <a className="act act-main" href={telHref(s.phones[0])}><Icon name="call" />اتصل</a> : null}
          {wa ? <a className="act" href={`https://wa.me/${wa}`} title="لو الرقم عليه واتساب"><Icon name="chat" />واتساب</a> : null}
          {s.website ? <a className="act" href={s.website}><Icon name="web" />الموقع</a> : null}
          {fb ? <a className="act" href={fb}><Icon name="page" />Facebook</a> : null}
          {dirHref ? <a className="act" href={dirHref}><Icon name="pin" />{hasPos ? "الاتجاهات" : "الخريطة"}</a> : null}
          {demo ? null : <CompareButton slug={s.slug} name={name} />}
        </nav> : null}
        <Tabs tabs={tabs} />
        {similar.length ? <section className="block"><div className="sec-head"><h2>أماكن شبهها في {area}</h2><Link href={`/schools/?kind=${s.kind}&area=${s.area}${s.type ? `&type=${s.type}` : ""}`}>شوف الكل</Link></div><div className="rail">{similar.map((x) => <SchoolCard key={x.slug} s={x} />)}</div></section> : null}
        <footer className="fineprint">{demo ? <p>كل اللي في الصفحة دي (الاسم، المصاريف، التقييم والآراء) بيانات غير حقيقية معمولة للتوضيح بس.</p> : <>
          <p><Stamp status={s.status} date={s.checked} /></p>
          {missing.length ? <p className="missing">لسه مش موثّق عندنا: {missing.join("، ")}. مش بنكتب معلومة من غير مصدر.</p> : null}
          <p><a href={issue}>صحّح معلومة أو ابعت مصدر</a>{s.email ? <> · <a href={`mailto:${s.email}`} dir="ltr">{s.email}</a></> : null}{social.filter(([k]) => k !== "facebook").map(([k, v]) => <span key={k}> · <a href={v}>{SOCIAL[k] || k}</a></span>)}</p>
          <details id="sources"><summary>مصادر البيانات ({s.sources.length})</summary><ul className="sources">{s.sources.map((x, i) => <li key={i}><a href={x.url}>{x.name}</a><span>اتراجع في {monthAr(x.date)}{x.license ? ` · ${x.license}` : ""}</span></li>)}</ul></details>
</>}
        </footer>
      </div>
    </>
  );
}
