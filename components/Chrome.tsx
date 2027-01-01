"use client";
// Client components on purpose: the header and footer are the same on every page, and as client components they are not
// repeated inside each page's inline data (about 4 KB less per page, twice: the HTML and the .txt payload).
import Link from "next/link";
import { BASE as base, REPO } from "@/lib/site";
const NAV = [["المدارس", "/schools/?kind=school"], ["الحضانات", "/schools/?kind=nursery"], ["الجامعات والمعاهد", "/schools/?kind=higher"], ["المناطق", "/areas/"], ["قارن", "/compare/"], ["إزاي بنوثّق", "/about/"]];
export function Header() {
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link href="/" className="brand"><img src={`${base}/logo.svg`} alt="" width={44} height={44} /><span><b>اتقبل</b><small>حضانات · مدارس · جامعات</small></span></Link>
        <nav aria-label="الأقسام">{NAV.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      </div>
    </header>
  );
}
export function Footer({ coverage }: { coverage: string }) {
  return (
    <footer className="site-footer">
      <div className="wrap cols">
        <div><b className="f-brand">اتقبل</b><p>دليل حضانات ومدارس وجامعات {coverage}. كل معلومة عليها مصدرها وتاريخها، واللي مش متأكدين منه بنقول عليه.</p></div>
        <div><b>تصفّح</b>{NAV.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</div>
        <div><b>ساعدنا نظبط البيانات</b><a href={`${REPO}/issues/new`}>بلّغ عن معلومة غلط أو ناقصة</a><Link href="/about/">مصادر البيانات وطريقة التوثيق</Link></div>
      </div>
      <div className="wrap legal">نسخة تجريبية. بيانات الخريطة © مساهمو <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> برخصة ODbL. جزء من بيانات المدارس مصدره <a href="https://www.easyschools.org">EasySchools</a> والمصدر مكتوب في صفحة كل مدرسة. راجع المدرسة نفسها قبل أي قرار.</div>
    </footer>
  );
}
