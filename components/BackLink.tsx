"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
// Goes back to the exact results the visitor came from (same filters), or to the place's own area when they landed here directly.
export default function BackLink({ fallback, label }: { fallback: string; label: string }) {
  const [q, setQ] = useState<string | null>(null);
  useEffect(() => { try { setQ(sessionStorage.getItem("etqabal.results")); } catch {} }, []);
  return <Link className="back" href={q ? `/schools/${q}` : fallback}><span aria-hidden="true">→</span> {q ? "رجوع للنتايج" : label}</Link>;
}
