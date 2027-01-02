"use client";
// A client component on purpose: only its props (the record and the packed cards) are written into each page, not the rendered tree twice.
// Nothing here may import lib/data (that would put every record into the browser bundle).
import { useState } from "react";
import Link from "next/link";
import BackLink from "@/components/BackLink";
import CompareButton from "@/components/CompareButton";
import Fees from "@/components/Fees";
import ReviewsPanel from "@/components/Reviews";
import { Skyline } from "@/components/Art";
import { Stars } from "@/components/Stars";
import { Icon, Mono, SchoolCard, mapsSearch, toneKey } from "@/components/ui";
import { REPO } from "@/lib/site";
import { REVIEWS_LIVE } from "@/lib/reviews";
import type { Review, School } from "@/lib/types";
import { CURR, GENDER, KIND, KINDS, SOCIAL, TYPE, TYPE_HINT, feeFull, feeOf, fmtRating, monthAr, ratingCount, ratingOf, stagesText, telHref, title, waNumber, areaLabel, unpack, type PackedCard } from "@/lib/labels";

const hostName = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const tidy = (x: string) => x.replace(/ه(?= |$)/g, "ة").replace(/^انشطة/, "أنشطة");
const ext = { target: "_blank", rel: "noopener" } as const;
function Facebook({ url, name }: { url: string; name: string }) {
  const [open, setOpen] = useState(false);
  return open ? <iframe className="fb" title={`صفحة ${name} على Facebook`} src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(url)}&tabs=timeline&width=500&height=560&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`} />
    : <button type="button" className="btn" onClick={() => setOpen(true)}><Icon name="page" />اعرض صور وأخبار صفحتهم على Facebook</button>;
}
export default function SchoolProfile({ s, similar: packed, reviews }: { s: School; similar: PackedCard[]; reviews: Review[] }) {
  const similar = packed.map(unpack), name = title(s), area = areaLabel(s.area), fee = feeOf(s), stages = stagesText(s), wa = waNumber(s.phones), rating = ratingOf(s);
  const hasPos = s.lat != null && s.lng != null, d = 0.005, kindName = s.kind === "nursery" ? "الحضانة" : s.kind === "higher" ? "المكان" : "المدرسة";
  const fb = s.social?.facebook || null, other = Object.entries(s.social || {}).filter(([k, v]) => v && k !== "facebook") as [string, string][];
  const maps = mapsSearch(name, s.address || area), dir = hasPos ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}` : maps;
  const place = s.address || (s.district && s.district !== area ? s.district : null);
  const issue = `${REPO}/issues/new?title=${encodeURIComponent("تصحيح بيانات: " + name)}&body=${encodeURIComponent(`المكان: ${name} (${s.slug})\nالمعلومة الغلط أو الناقصة:\nالمصدر الصحيح (رابط):\n`)}`;
  const noContact = !s.phones.length && !s.email && !s.website && !fb;
  const facts: [string, string, React.ReactNode][] = [];
  if (stages) facts.push(["stairs", "المراحل", stages]);
  if (s.curricula.length) facts.push(["book", "المناهج", s.curricula.map((c) => CURR[c] || c).join("، ")]);
  if (s.type) facts.push(["tag", "النوع", <>{TYPE[s.type]}<small>{s.typeAuto ? "مستنتج من اسم المدرسة" : TYPE_HINT[s.type]}</small></>]);
  if (s.gender) facts.push(["people", "الطلبة", GENDER[s.gender]]);
  return (
    <div className={`profile t-${toneKey(s)}`}>
      <div className="p-cover" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <Skyline key={i} />)}</div>
      <div className="wrap">
        <header className="p-head">
          <BackLink fallback={`/schools/?kind=${s.kind}&area=${s.area}`} label={`كل ${KINDS[s.kind]} في ${area}`} />
          <div className="p-id">
            <Mono s={s} size={104} />
            <div className="p-name">
              <h1>{name}</h1>
              {s.nameAr && s.nameEn ? <p className="en" dir="ltr">{s.nameEn}</p> : null}
              <div className="badges"><span className="badge-type">{s.type ? TYPE[s.type] : KIND[s.kind]}</span><Link className="badge-area" href={`/areas/${s.area}/`}><Icon name="pin" size={16} />{area}</Link></div>
              {rating ? <p className="p-rate"><Stars value={rating.value} size={18} /><b>{fmtRating(rating.value)}</b><a href={rating.url} {...ext}>{ratingCount(rating.count)} على {rating.source}</a></p> : null}
            </div>
          </div>
        </header>

        <div className="p-grid">
          <div className="p-main">
            <section className={`box fee-box${fee ? "" : " fee-none"}`}>
              <span className="box-ico"><Icon name="money" size={26} /></span>
              <div>
                <h2>المصاريف في السنة</h2>
                {fee ? <><b className="fee-big">{feeFull(fee)}</b><p className="sub">حسب {fee.src}{fee.year ? `، سنة ${fee.year}` : s.feeRange?.updated ? `، آخر تحديث عندهم ${monthAr(s.feeRange.updated)}` : ""}. اتأكد من {kindName} قبل ما تقرر.</p></>
                  : <><b className="fee-ask">مش معلنة</b><p className="sub">{s.phones.length || wa ? `اسأل ${kindName} مباشرة، أرقام التواصل موجودة في الصفحة.` : `اسأل ${kindName} مباشرة.`}</p></>}
              </div>
            </section>

            {facts.length ? <ul className="p-facts">{facts.map(([i, k, v]) => <li key={k}><span className="box-ico"><Icon name={i} size={24} /></span><div><span>{k}</span><b>{v}</b></div></li>)}</ul> : null}

            {s.admission?.note || s.admission?.url ? <section className="box"><h2 className="box-h"><Icon name="form" size={22} />التقديم</h2>{s.admission.note ? <p>{s.admission.note}</p> : null}{s.admission.url ? <a className="btn btn-accent" href={s.admission.url} {...ext}>افتح صفحة التقديم الرسمية</a> : null}</section> : null}
            {s.fees.length ? <section className="box"><h2 className="box-h"><Icon name="money" size={22} />المصاريف بالتفصيل</h2><Fees fees={s.fees} /></section> : null}
            {s.about || s.features.length ? <section className="box"><h2 className="box-h"><Icon name="flag" size={22} />عن {kindName}</h2>{s.about ? <p>{s.about}</p> : null}{s.features.length ? <ul className="feats">{s.features.map((x) => <li key={x}><Icon name="check" size={16} />{tidy(x)}</li>)}</ul> : null}</section> : null}
            <section className="box"><h2 className="box-h"><Icon name="pin" size={22} />المكان</h2>
              <p>{place ? `${place}` : area}</p>
              {hasPos ? <iframe className="map" title={`خريطة ${name}`} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${s.lng! - d}%2C${s.lat! - d}%2C${s.lng! + d}%2C${s.lat! + d}&layer=mapnik&marker=${s.lat}%2C${s.lng}`} /> : null}
              <div className="btn-row"><a className="btn" href={dir} {...ext}><Icon name="pin" />{hasPos ? "الاتجاهات" : "افتح في خرائط جوجل"}</a><a className="btn" href={maps} {...ext}><Icon name="camera" />صور وتقييمات المكان على جوجل</a></div>
            </section>
            {s.preview || fb ? <section className="box"><h2 className="box-h"><Icon name="camera" size={22} />صور وأخبار</h2>
              {s.preview && s.website ? <a className="photo" href={s.website} {...ext}><img src={s.preview} alt={`صورة من موقع ${name}`} referrerPolicy="no-referrer" loading="lazy" onError={(e) => { e.currentTarget.parentElement!.style.display = "none"; }} /></a> : null}
              {fb ? <Facebook url={fb} name={name} /> : null}</section> : null}
            {REVIEWS_LIVE ? <section className="box"><ReviewsPanel slug={s.slug} name={name} external={rating} initial={reviews} /></section> : null}
          </div>

          <aside className="p-side">
            <section className="box contact" aria-label="التواصل">
              <h2>تواصل مع {kindName}</h2>
              {s.phones.map((p, i) => <a key={p} className={`c-row${i ? "" : " c-main"}`} href={telHref(p)}><Icon name="call" size={22} /><span><small>{/^01/.test(p) ? "موبايل" : /^1\d{4}$/.test(p) ? "خط ساخن" : "تليفون"}</small><b dir="ltr">{p}</b></span></a>)}
              {wa ? <a className="c-row" href={`https://wa.me/${wa}`} {...ext}><Icon name="chat" size={22} /><span><small>واتساب (لو الرقم مفعّل عليه)</small><b dir="ltr">0{wa.slice(2)}</b></span></a> : null}
              {s.email ? <a className="c-row" href={`mailto:${s.email}`}><Icon name="mail" size={22} /><span><small>إيميل</small><b dir="ltr">{s.email}</b></span></a> : null}
              {s.website ? <a className="c-row" href={s.website} {...ext}><Icon name="web" size={22} /><span><small>الموقع الرسمي</small><b dir="ltr">{hostName(s.website)}</b></span></a> : null}
              {fb ? <a className="c-row" href={fb} {...ext}><Icon name="page" size={22} /><span><small>صفحتهم</small><b>Facebook</b></span></a> : null}
              {other.map(([k, v]) => <a key={k} className="c-row" href={v} {...ext}><Icon name="web" size={22} /><span><small>حسابهم على</small><b>{SOCIAL[k] || k}</b></span></a>)}
              {noContact ? <><p className="sub">مالقيناش رقم أو موقع منشور ليهم. غالبًا هتلاقيه على خرائط جوجل.</p><a className="btn btn-primary" href={maps} {...ext}><Icon name="search" />دوّر على رقمهم في جوجل</a></> : null}
              <CompareButton slug={s.slug} name={name} />
            </section>
            <details className="box src"><summary>مصدر البيانات وآخر مراجعة</summary>
              <ul className="sources">{s.sources.map((x, i) => <li key={i}><a href={x.url} {...ext}>{x.name}</a><span>{monthAr(x.date)}{x.license ? ` · ${x.license}` : ""}</span></li>)}</ul></details>
            <a className="report" href={issue} {...ext}><Icon name="flag" size={18} />بلّغ عن معلومة غلط</a>
          </aside>
        </div>

        {similar.length ? <section className="p-similar"><div className="sec-head"><h2>أماكن قريبة منها في {area}</h2><Link className="btn btn-sm" href={`/schools/?kind=${s.kind}&area=${s.area}${s.type ? `&type=${s.type}` : ""}`}>شوف الكل</Link></div><div className="rail">{similar.map((x) => <SchoolCard key={x.slug} s={x} />)}</div></section> : null}
      </div>
      {s.phones.length || wa ? <nav className="p-bar" aria-label="تواصل سريع">
        {s.phones.length ? <a className="btn btn-primary" href={telHref(s.phones[0])}><Icon name="call" />اتصل</a> : null}
        {wa ? <a className="btn" href={`https://wa.me/${wa}`} {...ext}><Icon name="chat" />واتساب</a> : null}
        <a className="btn" href={dir} {...ext}><Icon name="pin" />الاتجاهات</a>
      </nav> : null}
    </div>
  );
}
