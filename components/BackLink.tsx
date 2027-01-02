"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
// One clear way back: to the exact results the visitor came from, or to the area's list when they landed here directly.
export default function BackLink({ fallback, label }: { fallback: string; label: string }) {
  const [q, setQ] = useState<string | null>(null);
  useEffect(() => { try { setQ(sessionStorage.getItem("etqabal.results")); } catch {} }, []);
  return <Link className="back" href={q ? `/schools/${q}` : fallback}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M8 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>{q ? "رجوع لنتايج البحث" : label}</Link>;
}
