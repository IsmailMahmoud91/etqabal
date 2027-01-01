import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SchoolCard } from "@/components/ui";
import { areas, schools } from "@/lib/data";
import { KINDS, TYPE } from "@/lib/labels";
export const dynamicParams = false;
export function generateStaticParams() { return areas.map((a) => ({ slug: a.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const a = areas.find((x) => x.slug === slug); return a ? { title: `مدارس وحضانات ${a.nameAr}` } : {}; }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const a = areas.find((x) => x.slug === slug); if (!a) notFound();
  const list = schools.filter((s) => s.area === a.slug);
  const types = Object.keys(TYPE).map((t) => [t, list.filter((s) => s.type === t).length] as const).filter(([, n]) => n);
  return (<><section className="band"><div className="wrap"><nav className="crumbs"><Link href="/areas/">المناطق</Link></nav><h1>{a.nameAr}</h1><p>{list.length} مكان عندنا في المنطقة دي لحد دلوقتي.</p>
    <div className="tags on-dark">{types.map(([t, n]) => <Link className="tag" key={t} href={`/schools/?kind=school&area=${a.slug}&type=${t}`}>{TYPE[t]} · {n}</Link>)}</div></div></section>
    <div className="wrap section">{(["school", "nursery", "higher"] as const).map((k) => { const l = list.filter((s) => s.kind === k); return l.length ? <section key={k}><h2>{KINDS[k]} ({l.length})</h2><div className="grid">{l.slice(0, 12).map((s) => <SchoolCard key={s.slug} s={s} />)}</div>{l.length > 12 ? <p><Link className="btn" href={`/schools/?kind=${k}&area=${a.slug}`}>اعرض الكل ({l.length})</Link></p> : null}</section> : null; })}
      {!list.length ? <div className="empty"><b>لسه ما جمعناش بيانات المنطقة دي</b><span>بنضيف المناطق بالترتيب. تقدر تبلّغنا عن مكان ناقص.</span></div> : null}</div></>);
}
