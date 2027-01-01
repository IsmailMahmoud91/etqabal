import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompareButton from "@/components/CompareButton";
import { Missing, Mono, SchoolCard, Stamp } from "@/components/ui";
import { REPO, areaName, schools } from "@/lib/data";
import { CURR, GENDER, KIND, SOCIAL, STAGE, TYPE, egp, monthAr, title } from "@/lib/labels";

export const dynamicParams = false;
export function generateStaticParams() { return schools.map((s) => ({ slug: s.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  return s ? { title: `${title(s)} — ${areaName(s.area)}`, description: `${KIND[s.kind]} في ${areaName(s.area)}: النوع، المراحل، التواصل والمكان بمصادرها.` } : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const s = schools.find((x) => x.slug === slug);
  if (!s) notFound();
  const typeLabel = s.type ? TYPE[s.type] : null;
  const social = Object.entries(s.social || {}).filter(([, v]) => v) as [string, string][];
  const similar = schools.filter((x) => x.area === s.area && x.kind === s.kind && x.slug !== s.slug).sort((a, b) => Number(b.type === s.type) - Number(a.type === s.type)).slice(0, 3);
  const d = 0.006;
  const fb = s.social?.facebook && /facebook\.com\/[^/?#]+/.test(s.social.facebook) && !/sharer|share\//.test(s.social.facebook) ? s.social.facebook : null;
  const glance: [string, string][] = [
    ["النوع", typeLabel || KIND[s.kind]],
    ["المراحل", s.grades ? `${s.grades.from} إلى ${s.grades.to}` : s.stages.length ? s.stages.map((x) => STAGE[x]).join("، ") : "غير متوفر"],
    ["المنطقة", areaName(s.area)],
    ["المصاريف", s.fees.length ? `من ${egp(Math.min(...s.fees.map((f) => f.amount)), s.fees[0].currency)}` : s.feeRange ? (s.feeRange.min === s.feeRange.max ? egp(s.feeRange.min) : `${s.feeRange.min.toLocaleString("en-US")} – ${egp(s.feeRange.max)}`) : "غير متوفر"],
  ];
  const issue = `${REPO}/issues/new?title=${encodeURIComponent("تصحيح بيانات: " + title(s))}&body=${encodeURIComponent(`المكان: ${title(s)} (${s.slug})\nالمعلومة الغلط أو الناقصة:\nالمصدر الصحيح (رابط):\n`)}`;
  const missing = [!s.about && "نبذة عن المكان", !s.grades && !s.stages.length && "الصفوف المتاحة", !s.fees.length && !s.feeRange && "المصاريف", !s.admission?.url && "مواعيد وشروط التقديم", !s.phones.length && !s.website && "بيانات التواصل"].filter(Boolean) as string[];
  return (
    <>
      <section className="band school-hero"><div className="wrap">
        <nav className="crumbs" aria-label="المسار"><Link href="/">الرئيسية</Link> ‹ <Link href={`/areas/${s.area}/`}>{areaName(s.area)}</Link></nav>
        <div className="head">
          <Mono s={s} size={96} />
          <div>
            <h1>{title(s)}</h1>
            {s.nameAr && s.nameEn ? <p className="en" dir="ltr">{s.nameEn}</p> : null}
            <div className="tags on-dark"><span className="tag">{KIND[s.kind]}</span>{typeLabel ? <span className="tag">{typeLabel}</span> : null}{s.gender ? <span className="tag">{GENDER[s.gender]}</span> : null}{s.curricula.map((c) => <span className="tag" key={c}>{CURR[c] || c}</span>)}<span className="tag">{areaName(s.area)}</span></div>
          </div>
        </div>
      </div></section>
      <div className="wrap school">
        <div className="school-main">
          {missing.length ? <div className="missing"><Stamp status="stale" /> لسه ما وثّقناش: <b>{missing.join("، ")}</b>. مش بنكتب معلومة من غير مصدر، فسبناها فاضية. <a href={issue}>عندك مصدر؟ ابعته</a>.</div> : null}
          {s.preview ? <a className="cover" href={s.website!}><img src={s.preview} alt={`صورة من موقع ${title(s)} الرسمي`} referrerPolicy="no-referrer" loading="lazy" /><span>الصورة من الموقع الرسمي للمدرسة</span></a> : null}
          <dl className="glance">{glance.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v === "غير متوفر" ? "na" : ""}>{v}</dd></div>)}</dl>
          <section><h2>عن المكان</h2>
            {s.about ? <p>{s.about}</p> : null}
            {s.type && s.typeAuto ? <p className="note">النوع ({typeLabel}) اتحدد آليًا من اسم المكان أو من القائمة اللي جه منها، وممكن يكون مش دقيق. <a href={issue}>صحّحه</a>.</p> : null}
            {!s.type && s.kind === "school" ? <p className="note">نوع المدرسة (حكومي، خاص، لغات…) مش واضح من المصدر، فسبناه غير محدد.</p> : null}
            {s.features.length ? <ul className="feat">{s.features.map((x) => <li key={x}>{x}</li>)}</ul> : null}
          </section>
          <section><h2>الصفوف والمصاريف</h2>
            {s.grades ? <p>الصفوف المتاحة: من <b>{s.grades.from}</b> إلى <b>{s.grades.to}</b>.</p> : s.stages.length ? <p>المراحل حسب اسم المكان: {s.stages.map((x) => STAGE[x]).join("، ")}.</p> : null}
            {s.fees.length ? (
              <div className="table-scroll"><table className="fees"><thead><tr><th scope="col">الصف</th><th scope="col">المصاريف في السنة</th><th scope="col">السنة الدراسية</th><th scope="col">المصدر</th></tr></thead>
                <tbody>{s.fees.map((f, i) => <tr key={i}><th scope="row">{f.grade}</th><td>{egp(f.amount, f.currency)}{f.note ? <small> {f.note}</small> : null}</td><td>{f.year}</td><td><a href={f.sourceUrl}>المصدر</a></td></tr>)}</tbody></table></div>
            ) : s.feeRange ? <p>المصاريف في السنة: <b>{s.feeRange.min === s.feeRange.max ? egp(s.feeRange.min) : `من ${egp(s.feeRange.min)} لـ ${egp(s.feeRange.max)}`}</b>. <span className="note">الرقم ده حسب {s.feeRange.source}{s.feeRange.updated ? `، وآخر تحديث عندهم ${monthAr(s.feeRange.updated)}` : ""}. لسه ما راجعناهوش مع المدرسة، فاتأكد منها قبل ما تعتمد عليه.</span></p> : null}
          </section>
          <section><h2>التقديم</h2>
            {s.admission?.note ? <p>{s.admission.note}</p> : null}
            {s.admission?.url ? <p><a className="btn btn-accent" href={s.admission.url}>صفحة التقديم الرسمية</a></p> : null}
            <p className="note">لحد ما نوثّق المواعيد، أضمن طريقة إنك تكلّم المكان مباشرة من بيانات التواصل.</p>
          </section>
          <section><h2>المكان</h2>
            {s.address ? <p>{s.address}</p> : s.district ? <p>{s.district}</p> : null}
            {s.lat != null && s.lng != null ? (<>
              <iframe className="map" title={`خريطة ${title(s)}`} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${s.lng - d}%2C${s.lat - d}%2C${s.lng + d}%2C${s.lat + d}&layer=mapnik&marker=${s.lat}%2C${s.lng}`} />
              <p className="links"><a href={`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=17/${s.lat}/${s.lng}`}>افتح الخريطة</a><a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}>الاتجاهات على Google Maps</a><a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${s.lat},${s.lng}`}>شوف الشارع (Street View)</a></p>
            </>) : <Missing what="إحداثيات المكان" />}
          </section>
          {fb ? <section><h2>صور وأخبار المدرسة</h2><p className="note">معروضة مباشرة من صفحة المدرسة الرسمية على Facebook.</p><iframe className="fb" title={`صفحة ${title(s)} على Facebook`} loading="lazy" src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(fb)}&tabs=timeline&width=500&height=640&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=false`} /></section> : null}
          <section><h2>التقييمات</h2><p className="note">التقييمات من أولياء الأمور هتتفتح قريب. مش بنعرض تقييمات منقولة من مواقع تانية.</p></section>
          <section><h2>مصادر البيانات</h2>
            <ul className="sources">{s.sources.map((x, i) => <li key={i}><a href={x.url}>{x.name}</a><span>اتراجع في {monthAr(x.date)}{x.license ? ` · ${x.license}` : ""}</span></li>)}</ul>
            <p><a href={issue}>بلّغ عن معلومة غلط أو ناقصة</a></p>
          </section>
          {similar.length ? <section><h2>أماكن شبهها في {areaName(s.area)}</h2><div className="grid">{similar.map((x) => <SchoolCard key={x.slug} s={x} />)}</div></section> : null}
        </div>
        <aside className="school-side">
          <Stamp status={s.status} date={s.checked} />
          <h2>التواصل</h2>
          {s.phones.length ? s.phones.map((p) => <a key={p} className="btn btn-primary" href={`tel:${p.replace(/[^+\d]/g, "")}`} dir="ltr">{p}</a>) : null}
          {s.website ? <a className="btn" href={s.website}>الموقع الرسمي</a> : null}
          {s.email ? <a className="btn" href={`mailto:${s.email}`} dir="ltr">{s.email}</a> : null}
          {social.map(([k, v]) => <a key={k} className="btn" href={v}>{SOCIAL[k] || k}</a>)}
          {!s.phones.length && !s.website && !s.email && !social.length ? <p className="note">مفيش بيانات تواصل موثّقة لسه.</p> : null}
          <CompareButton slug={s.slug} />
        </aside>
      </div>
    </>
  );
}
