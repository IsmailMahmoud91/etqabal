import type { Metadata } from "next";
import Results from "@/components/Results";
import { areas, schools } from "@/lib/data";
export const metadata: Metadata = { title: "بحث المدارس والحضانات والجامعات" };
export default function Page() { return <Results schools={schools} areas={areas.map((a) => ({ slug: a.slug, nameAr: a.nameAr }))} />; }
