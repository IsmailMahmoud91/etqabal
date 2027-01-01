import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/Chrome";
import { CompareTray } from "@/components/CompareButton";
import { COVERAGE } from "@/lib/data";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata: Metadata = {
  title: { default: `اتقبل — اختار المدرسة أو الحضانة الصح في ${COVERAGE}`, template: "%s — اتقبل" },
  description: `دليل حضانات ومدارس وجامعات ${COVERAGE}: المصاريف، النوع، المراحل، التواصل، المكان، وكل معلومة عليها مصدرها وتاريخها.`,
  icons: { icon: `${base}/logo.svg` },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <a href="#main" className="skip">انتقل للمحتوى</a>
        <Header />
        <main id="main">{children}</main>
        <Footer coverage={COVERAGE} />
        <CompareTray />
      </body>
    </html>
  );
}
