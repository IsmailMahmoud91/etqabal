import type { Metadata } from "next";
import Results from "@/components/Results";
import { cards } from "@/components/cards";
import { areas } from "@/lib/data";
export const metadata: Metadata = { title: "بحث المدارس والحضانات والجامعات" };
export default function Page() { return <Results schools={cards} areas={areas.map((a) => ({ slug: a.slug, nameAr: a.nameAr }))} />; }
