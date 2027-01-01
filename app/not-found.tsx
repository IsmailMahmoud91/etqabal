import Link from "next/link";
export default function NotFound() { return <div className="wrap section"><div className="empty"><b>الصفحة دي مش موجودة</b><span>ممكن يكون الرابط اتغيّر.</span><Link className="btn btn-primary" href="/">ارجع للرئيسية</Link></div></div>; }
