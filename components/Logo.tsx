"use client";
import { useState } from "react";
// Shows the icon of the school's own official website (served through Google's favicon service, nothing is copied),
// and falls back to the letter monogram when there is no website or no icon.
export default function Logo({ website, fbPic, size, children }: { website: string | null; fbPic?: string | null; size: number; children: React.ReactNode }) {
  const [ok, setOk] = useState(true); const [fbOk, setFbOk] = useState(true);
  if (fbPic && fbOk) return <img className="logo-img" src={fbPic} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={() => setFbOk(false)} />;
  let host = ""; try { host = website ? new URL(website).hostname : ""; } catch {}
  if (!host || !ok || /facebook|instagram|linktr|wa\.me|google|youtube/.test(host)) return <>{children}</>;
  return <img className="logo-img" src={`https://www.google.com/s2/favicons?domain=${host}&sz=128`} alt="" width={size} height={size} loading="lazy" onError={() => setOk(false)} onLoad={(e) => { if (e.currentTarget.naturalWidth < 32) setOk(false); }} />;
}
