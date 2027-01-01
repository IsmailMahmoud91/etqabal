"use client";
import { useEffect, useState } from "react";
// Keeps the school profile short: one panel at a time. Every panel is in the HTML; a #hash opens its tab.
export default function Tabs({ tabs }: { tabs: { id: string; label: string; node: React.ReactNode }[] }) {
  const [on, setOn] = useState(tabs[0]?.id);
  useEffect(() => {
    const pick = () => { const h = window.location.hash.slice(1); if (tabs.some((t) => t.id === h)) setOn(h); };
    pick(); window.addEventListener("hashchange", pick); return () => window.removeEventListener("hashchange", pick);
  }, [tabs]);
  // On a phone the tab strip scrolls sideways: keep the open tab in view (for example when a #reviews link opened it).
  useEffect(() => { const el = document.getElementById(`tab-${on}`), strip = el?.parentElement; if (el && strip && strip.scrollWidth > strip.clientWidth) el.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [on]);
  if (tabs.length === 1) return <div className="tabpanel">{tabs[0].node}</div>;
  const key = (e: React.KeyboardEvent, i: number) => { const d = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0; if (!d) return; const n = tabs[(i + d + tabs.length) % tabs.length]; setOn(n.id); document.getElementById(`tab-${n.id}`)?.focus(); };
  return (
    <div>
      <div className="tabs" role="tablist" aria-label="أقسام الصفحة">{tabs.map((t, i) => <button type="button" key={t.id} id={`tab-${t.id}`} role="tab" aria-selected={on === t.id} aria-controls={`panel-${t.id}`} tabIndex={on === t.id ? 0 : -1} onClick={() => setOn(t.id)} onKeyDown={(e) => key(e, i)}>{t.label}</button>)}</div>
      {tabs.map((t) => <div key={t.id} className="tabpanel" id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={on !== t.id}>{t.node}</div>)}
    </div>
  );
}
