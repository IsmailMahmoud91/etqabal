"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Rating, Review } from "@/lib/types";
import { fmtRating, monthAr, ratingCount } from "@/lib/labels";
import { RELATION, getReviews, markHelpful, summarize } from "@/lib/reviews";
import { Star, Stars } from "./Stars";
import ReviewForm from "./ReviewForm";

// External aggregate rating: always with the name of its source, the link to it and the date we copied it.
function External({ r }: { r: Rating }) {
  return (
    <section className="rv-ext" aria-label={`تقييم على ${r.source}`}>
      <div className="rv-big"><b>{fmtRating(r.value)}</b><span>من 5</span></div>
      <div className="rv-ext-body">
        <Stars value={r.value} size={20} />
        <p><b>{ratingCount(r.count)} على {r.url ? <a href={r.url} rel="noopener">{r.source}</a> : r.source}</b></p>
        <p className="note">منقول زي ما هو من {r.source}{r.date ? ` في ${monthAr(r.date)}` : ""}. ده مش تقييم اتقبل، وما راجعناهوش.{r.url ? <> <a href={r.url} rel="noopener">اقرا التقييمات في المصدر</a></> : null}</p>
      </div>
    </section>
  );
}
const Bar = ({ part }: { part: number }) => <span className="rv-bar" aria-hidden="true"><span style={{ width: `${Math.round(part * 100)}%` }} /></span>;

function Helpful({ id, n }: { id: string; n: number }) {
  const [on, setOn] = useState(false);
  return <button type="button" className="rv-help" aria-pressed={on} onClick={() => { setOn(!on); if (!on) void markHelpful(id); }}>مفيدة<span>{n + (on ? 1 : 0)}</span></button>;
}
function Card({ r }: { r: Review }) {
  return (
    <li className="rv-card">
      <div className="rv-card-head"><Stars value={r.rating} /><span className="sr">{r.rating} من 5</span><h3>{r.title}</h3></div>
      <p className="meta">{[RELATION[r.relation], r.stage, r.schoolYear ? `سنة ${r.schoolYear}` : null].filter(Boolean).join(" · ")} · <span>{monthAr(r.date)}</span></p>
      <p className="rv-text">{r.text}</p>
      {r.pros || r.cons ? <dl className="rv-pc">{r.pros ? <div className="pro"><dt>المميزات</dt><dd>{r.pros}</dd></div> : null}{r.cons ? <div className="con"><dt>العيوب</dt><dd>{r.cons}</dd></div> : null}</dl> : null}
      {r.reply ? <div className="rv-reply"><p className="meta"><b>رد المدرسة</b> · {monthAr(r.reply.date)}</p><p>{r.reply.text}</p></div> : null}
      <Helpful id={r.id} n={r.helpful} />
    </li>
  );
}
type Order = "new" | "helpful" | "high" | "low";
const ORDERS: [Order, string][] = [["new", "الأحدث"], ["helpful", "الأكثر إفادة"], ["high", "الأعلى تقييمًا"], ["low", "الأقل تقييمًا"]];
const FIRST = 4;

// The whole "التقييمات" tab: external rating (if any), Etqabal's own reviews (summary, list) and the form. Same component for real places and the demo.
export default function ReviewsPanel({ slug, name, external, initial, demo }: { slug: string; name: string; external: Rating | null; initial: Review[]; demo?: boolean }) {
  const [reviews, setReviews] = useState(initial);
  const [order, setOrder] = useState<Order>("new"); const [all, setAll] = useState(false);
  // Reviews come from getReviews (lib/reviews.ts). With a live backend this picks up reviews added after the site was built.
  useEffect(() => { let live = true; getReviews(slug).then((r) => { if (live && r.length) setReviews(r); }).catch(() => {}); return () => { live = false; }; }, [slug]);
  const sum = useMemo(() => summarize(reviews), [reviews]);
  const list = useMemo(() => [...reviews].sort((a, b) => (order === "helpful" ? b.helpful - a.helpful : order === "high" ? b.rating - a.rating : order === "low" ? a.rating - b.rating : 0) || b.date.localeCompare(a.date)), [reviews, order]);
  return (
    <>
      {external ? <External r={external} /> : null}
      <section className="block rv-own">
        <h2>تقييمات أولياء الأمور على اتقبل</h2>
        {sum ? (
          <div className="rv-sum">
            <div className="rv-big"><b>{fmtRating(sum.avg)}</b><span>من 5</span><Stars value={sum.avg} size={18} /><small>من {ratingCount(sum.count)} على اتقبل</small></div>
            <ul className="rv-dist" aria-label="توزيع التقييمات حسب عدد النجوم">{sum.dist.map((c, i) => <li key={i}><span className="k">{5 - i}<Star size={13} /><span className="sr"> نجوم:</span></span><Bar part={c / sum.count} /><span className="v">{c}</span></li>)}</ul>
            {sum.aspects.length ? <ul className="rv-aspects" aria-label="التقييم حسب الجانب">{sum.aspects.map((a) => <li key={a.key}><span className="k">{a.label}</span><Bar part={a.avg / 5} /><b className="v">{fmtRating(a.avg)}</b></li>)}</ul> : null}
          </div>
        ) : (
          <div className="rv-empty">
            <b>لسه مفيش تقييمات على اتقبل</b>
            <span>لما أولياء الأمور والطلبة يكتبوا عن {name}، هيظهر هنا التقييم العام، توزيع النجوم وتقييم كل جانب. مش بنعرض أي تقييم مش حقيقي.</span>
            <Link href="/demo/#reviews">شوف مثال لشكل التقييمات</Link>
          </div>
        )}
        {list.length ? (
          <>
            <div className="rv-list-head"><b>{ratingCount(list.length)}</b>{list.length > 2 ? <label className="sort"><span>رتّب بـ</span><select value={order} onChange={(e) => setOrder(e.target.value as Order)}>{ORDERS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label> : null}</div>
            <ul className="rv-list">{(all ? list : list.slice(0, FIRST)).map((r) => <Card key={r.id} r={r} />)}</ul>
            {!all && list.length > FIRST ? <button type="button" className="btn btn-sm more" onClick={() => setAll(true)}>اعرض باقي التقييمات ({list.length - FIRST})</button> : null}
          </>
        ) : null}
        <ReviewForm slug={slug} name={name} demo={demo} />
      </section>
    </>
  );
}
