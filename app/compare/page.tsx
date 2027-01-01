import type { Metadata } from "next";
import CompareTable from "@/components/CompareTable";
import { areas, schools } from "@/lib/data";
export const metadata: Metadata = { title: "قارن" };
export default function Page() {
  return (<><section className="band"><div className="wrap"><h1>قارن جنب بعض</h1><p>لحد 3 أماكن في جدول واحد. الخانة اللي مالهاش مصدر بتفضل "غير متوفر".</p></div></section>
    <div className="wrap section"><CompareTable schools={schools} areaNames={Object.fromEntries(areas.map((a) => [a.slug, a.nameAr]))} /></div></>);
}
