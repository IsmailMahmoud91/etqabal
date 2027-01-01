import type { Metadata } from "next";
import { Stamp } from "@/components/ui";
import { REPO, stats } from "@/lib/data";
import { monthAr } from "@/lib/labels";
export const metadata: Metadata = { title: "إزاي بنوثّق البيانات" };
export default function Page() {
  return (<><section className="band"><div className="wrap"><h1>إزاي بنوثّق البيانات</h1><p>القاعدة عندنا: مفيش معلومة من غير مصدر وتاريخ، واللي مش عارفينه بنقول إننا مش عارفينه.</p></div></section>
    <div className="wrap section prose">
      <h2>الحالات التلاتة</h2>
      <ul className="states"><li><Stamp status="reviewed" /><span>شخص من فريقنا قارن المعلومة بمصدرها الرسمي. لسه مفيش معلومات بالحالة دي في النسخة التجريبية.</span></li><li><Stamp status="auto" /><span>المعلومة اتجمعت آليًا من مصدر عام، ومكتوب جنبها المصدر وتاريخ آخر مراجعة.</span></li><li><Stamp status="stale" /><span>المعلومة ناقصة أو عدّى عليها وقت. بنسيبها فاضية ومش بنكمّلها بتخمين.</span></li></ul>
      <h2>المصادر الحالية</h2>
      <ul><li><b>OpenStreetMap</b>: أسماء الأماكن وإحداثياتها وبعض بيانات التواصل. نسخة {monthAr(stats.osmDate)}، برخصة ODbL.</li><li><b>المواقع الرسمية للمدارس</b>: المناهج، الصفوف، روابط التقديم، والمصاريف لو المدرسة ناشراها.</li></ul>
      <h2>اللي لسه مش موجود</h2>
      <ul><li>نوع المدرسة بيتحدد آليًا من الاسم في أغلب الأماكن، وممكن يغلط. الأماكن اللي اسمها مش واضح نوعها "غير محدد".</li><li>المصاريف ومواعيد التقديم موجودة بس للأماكن اللي لقينا لها مصدر رسمي.</li><li>التقييمات من أولياء الأمور لسه ما اتفتحتش.</li><li>الخريطة مش بتغطي كل المدارس، فقايمة كل منطقة مش كاملة.</li></ul>
      <h2>صحّح معلومة</h2>
      <p>لو لقيت معلومة غلط أو مكان ناقص، <a href={`${REPO}/issues/new`}>ابعتلنا التصحيح مع رابط المصدر</a>.</p>
    </div></>);
}
