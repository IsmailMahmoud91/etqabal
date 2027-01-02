"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAX, readNames, useCompare } from "./compare";

const Tick = ({ on }: { on: boolean }) => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" className="tick"><rect x="2.5" y="2.5" width="15" height="15" rx="4" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" />{on ? <path d="M6 10.3l2.7 2.7L14.2 7.4" fill="none" stroke="var(--surface)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /> : null}</svg>;

// Small toggle that sits on every card.
export function CompareToggle({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { list, toggle, full } = useCompare();
  const on = list.includes(slug);
  return <button type="button" className={`cmp-toggle ${className}`} aria-pressed={on} disabled={!on && full} title={!on && full ? `المقارنة بتاخد ${MAX} أماكن بس` : undefined} onClick={() => toggle(slug, name)} aria-label={`${on ? "شيل من المقارنة" : "ضيف للمقارنة"}: ${name}`}><Tick on={on} /><span>قارن</span></button>;
}
// Action-row version for the school page.
export default function CompareButton({ slug, name }: { slug: string; name: string }) {
  const { list, toggle, full } = useCompare();
  const on = list.includes(slug);
  return <button type="button" className="btn cmp-btn" onClick={() => toggle(slug, name)} disabled={!on && full} aria-pressed={on} title={!on && full ? `المقارنة بتاخد ${MAX} أماكن بس` : undefined} aria-label={on ? "شيلها من المقارنة" : "ضيفها للمقارنة"}><Tick on={on} />{on ? "في المقارنة" : "ضيفها للمقارنة"}</button>;
}
// Floating tray, shown on every page once something is picked.
export function CompareTray() {
  const { list, toggle, clear } = useCompare();
  const path = usePathname();
  if (!list.length || path.startsWith("/compare")) return null;
  const names = readNames();
  return (
    <aside className={`tray${list.length > 1 ? " tray-ready" : ""}`} aria-label="المقارنة">
      <div className="tray-in">
        <b>المقارنة <span>{list.length} من {MAX}</span></b>
        <ul>{list.map((sl) => <li key={sl}><span>{names[sl] || sl}</span><button type="button" onClick={() => toggle(sl)} aria-label={`شيل ${names[sl] || sl} من المقارنة`}>×</button></li>)}</ul>
        <button type="button" className="link" onClick={clear}>فضّيها</button>
        {list.length > 1 ? <Link className="btn btn-primary btn-sm" href="/compare/">قارن {list.length} أماكن</Link> : <span className="hint">اختار مكان كمان</span>}
      </div>
    </aside>
  );
}
