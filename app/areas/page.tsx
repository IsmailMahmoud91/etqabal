import type { Metadata } from "next";
import Link from "next/link";
import { areas, schools } from "@/lib/data";
import { feeOf } from "@/lib/labels";
export const metadata: Metadata = { title: "المناطق" };
export default function Page() {
  const n = (a: string, k: string) => schools.filter((s) => s.area === a && s.kind === k).length;
  return (<><section className="band"><div className="wrap"><h1>المناطق</h1><p>{areas.length} منطقة في القاهرة. بنبدأ بالقاهرة الجديدة والشروق، وبعدين باقي المناطق.</p></div></section>
    <div className="wrap section">{[1, 2, 3, 4].map((w) => <section key={w}><h2>{["القاهرة الجديدة والشروق (بنركّز عليها الأول)", "مناطق المرحلة التانية", "مناطق المرحلة التالتة", "باقي أحياء القاهرة"][w - 1]}</h2><div className="bento">{areas.filter((a) => a.wave === w).map((a) => <Link key={a.slug} href={`/areas/${a.slug}/`} className="tile"><b>{a.nameAr}</b><span className="big">{n(a.slug, "school")} مدرسة</span><span>{n(a.slug, "nursery")} حضانة · {n(a.slug, "higher")} جامعة ومعهد</span><span>{schools.filter((s) => s.area === a.slug && feeOf(s)).length} مكان مصاريفه منشورة</span></Link>)}</div></section>)}</div></>);
}
