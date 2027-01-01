import type { Metadata } from "next";
import Link from "next/link";
import { areas, schools } from "@/lib/data";
export const metadata: Metadata = { title: "المناطق" };
export default function Page() {
  const n = (a: string, k: string) => schools.filter((s) => s.area === a && s.kind === k).length;
  return (<><section className="band"><div className="wrap"><h1>المناطق</h1><p>{areas.length} منطقة في القاهرة، على 3 موجات. الموجة الأولى هي اللي بنركّز على بياناتها الأول.</p></div></section>
    <div className="wrap section">{[1, 2, 3].map((w) => <section key={w}><h2>الموجة {["الأولى", "التانية", "التالتة"][w - 1]}</h2><div className="bento">{areas.filter((a) => a.wave === w).map((a) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="tile"><b>{a.nameAr}</b><span className="big">{n(a.slug, "school")} مدرسة</span><span>{n(a.slug, "nursery")} حضانة · {n(a.slug, "higher")} جامعة ومعهد</span></Link>)}</div></section>)}</div></>);
}
