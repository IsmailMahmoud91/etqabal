"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
const KEY = "etqabal.compare";
export const readList = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export const writeList = (l: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };
export default function CompareButton({ slug }: { slug: string }) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => setList(readList()), []);
  const on = list.includes(slug), full = !on && list.length >= 3;
  const toggle = () => { const l = on ? list.filter((x) => x !== slug) : [...list, slug]; writeList(l); setList(l); };
  return (
    <div className="cmp">
      <button className="btn" onClick={toggle} disabled={full} aria-pressed={on}>{on ? "شيلها من المقارنة" : "ضيفها للمقارنة"}</button>
      {full ? <small>المقارنة بتاخد 3 أماكن بس.</small> : null}
      {list.length ? <Link href="/compare/">افتح المقارنة ({list.length})</Link> : null}
    </div>
  );
}
