import type { Metadata } from "next";
import SchoolProfile from "@/components/SchoolProfile";
import demo from "@/data/reviews-demo.json";
import type { School } from "@/lib/types";
import { DEMO_SLUG, getReviews } from "@/lib/reviews";

// A fictional school with invented fees, rating and reviews, to show what a full page looks like. Not indexed, not in search or compare.
export const metadata: Metadata = { title: "مدرسة تجريبية — مثال لشكل الصفحة", description: "صفحة تجريبية ببيانات غير حقيقية عشان نوضّح شكل التقييمات.", robots: { index: false, follow: false } };
export default async function Page() {
  const s = { ...(demo.school as unknown as School), slug: DEMO_SLUG };
  return (
    <>
      <p className="demo-banner" role="note"><b>صفحة تجريبية</b> دي صفحة تجريبية ببيانات غير حقيقية عشان نوضّح شكل التقييمات.</p>
      <SchoolProfile s={s} similar={[]} reviews={await getReviews(DEMO_SLUG)} demo />
    </>
  );
}
