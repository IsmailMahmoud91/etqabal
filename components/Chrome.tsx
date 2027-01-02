"use client";
// Client components on purpose: the same on every page, so they are not repeated inside each page's inline data.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BASE as base, REPO } from "@/lib/site";
const NAV = [["المدارس", "/schools/?kind=school"], ["الحضانات", "/schools/?kind=nursery"], ["الجامعات", "/schools/?kind=higher"], ["المناطق", "/areas/"], ["المقارنة", "/compare/"]];
export function Header() {
  const [open, setOpen] = useState(false), path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link href="/" className="brand"><img src={`${base}/logo.svg`} alt="" width={44} height={44} /><b>اتقبل</b></Link>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)} aria-label={open ? "اقفل القايمة" : "افتح القايمة"}><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
        <nav id="nav" aria-label="الأقسام" className={open ? "open" : ""}>{NAV.map(([t, h]) => <Link key={h} href={h} onClick={() => setOpen(false)} aria-current={path.startsWith(h.split("?")[0]) && !h.includes("?") ? "page" : undefined}>{t}</Link>)}</nav>
      </div>
    </header>
  );
}
export function Footer({ coverage }: { coverage: string }) {
  return (
    <footer className="site-footer">
      <div className="wrap cols">
        <div><Link href="/" className="brand"><img src={`${base}/logo.svg`} alt="" width={40} height={40} /><b>اتقبل</b></Link><p>دليل مدارس وحضانات وجامعات {coverage}. بنكتب مصدر كل معلومة، واللي مالوش مصدر مش بنكتبه.</p></div>
        <div><b>تصفّح</b>{NAV.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</div>
        <div><b>عن اتقبل</b><Link href="/about/">مصادر البيانات</Link><Link href="/privacy/">الخصوصية وشروط الاستخدام</Link><a href={`${REPO}/issues/new`} target="_blank" rel="noopener">بلّغ عن معلومة غلط أو اطلب حذف</a></div>
      </div>
      <div className="wrap legal">الخرائط © مساهمو <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. جزء من بيانات المدارس مصدره <a href="https://www.easyschools.org">EasySchools</a>. اتأكد من المدرسة نفسها قبل أي قرار.</div>
    </footer>
  );
}
