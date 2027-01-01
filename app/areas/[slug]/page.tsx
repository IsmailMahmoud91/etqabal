import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cards } from "@/components/cards";
import { SchoolCard } from "@/components/ui";
import { areas } from "@/lib/data";
import { KINDS, TYPE } from "@/lib/labels";
export const dynamicParams = false;
export function generateStaticParams() { return areas.map((a) => ({ slug: a.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const a = areas.find((x) => x.slug === slug); return a ? { title: `مدارس وحضانات ${a.nameAr}` } : {}; }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const a = areas.find((x) => x.slug === slug); if (!a) notFound();
  const list = cards.filter((s) => s.area === a.slug).sort((x, y) => y.score - x.score);
  const types = Object.keys(TYPE).map((t) => [t, list.filter((s) => s.kind === "school" && s.type === t).length] as const).filter(([, n]) => n);
  const withFee = list.filter((s) => s.fee).length, withPhone = list.filter((s) => s.phone).length;
  return (<><section className="band"><div className="wrap"><nav className="crumbs" aria-label="المسار"><Link href="/">الرئيسية</Link><span aria-hidden="true">‹</span><Link href="/areas/">المناطق</Link></nav><h1>{a.nameAr}</h1><p>{list.length} مكان عندنا في المنطقة دي لحد دلوقتي. {withFee} منهم مصاريفهم منشورة و{withPhone} ليهم تليفون.</p>
    {types.length ? <div className="tags on-dark">{types.map(([t, n]) => <Link className="tag" key={t} href={`/schools/?kind=school&area=${a.slug}&type=${t}`}>{TYPE[t]} · {n}</Link>)}</div> : null}</div></section>
    <div className="wrap section">{(["school", "nursery", "higher"] as const).map((k) => { const l = list.filter((s) => s.kind === k); return l.length ? <section key={k}><div className="sec-head"><div><h2>{KINDS[k]} ({l.length})</h2><p className="sub">الأكمل بيانات الأول.</p></div><Link className="btn btn-sm" href={`/schools/?kind=${k}&area=${a.slug}`}>{l.length > 9 ? `اعرض الكل وفلتر (${l.length})` : "افتح في البحث وفلتر"}</Link></div><div className="grid">{l.slice(0, 9).map((s) => <SchoolCard key={s.slug} s={s} />)}</div></section> : null; })}
      {!list.length ? <div className="empty"><b>لسه ما جمعناش بيانات المنطقة دي</b><span>بنضيف المناطق بالترتيب. تقدر تبلّغنا عن مكان ناقص.</span></div> : null}</div></>);
}
