import type { Metadata } from "next";
import CompareTable from "@/components/CompareTable";
import { cards } from "@/components/cards";
export const metadata: Metadata = { title: "قارن" };
export default function Page() {
  return (<><section className="band"><div className="wrap"><h1>قارن جنب بعض</h1><p>لحد 3 أماكن. المصاريف والتقييم الأول، والخانة اللي مالهاش مصدر بتفضل "غير متوفر".</p></div></section>
    <div className="wrap section"><CompareTable schools={cards} /></div></>);
}
