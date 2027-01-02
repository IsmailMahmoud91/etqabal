"use client";
import { useEffect, useRef, useState } from "react";
// The school's logo, shown from where the school itself keeps it: its Facebook page picture, then its website's icon.
// With neither, the letter mark passed as children.
export default function Logo({ website, fbPic, size, children }: { website: string | null; fbPic?: string | null; size: number; children: React.ReactNode }) {
  const [ok, setOk] = useState(true); const [fbOk, setFbOk] = useState(true); const ref = useRef<HTMLImageElement>(null);
  // A picture can fail before React attaches onError (the HTML is prebuilt), so check it once after mount.
  useEffect(() => { const el = ref.current; if (el && el.complete && !el.naturalWidth) { if (fbPic && fbOk) setFbOk(false); else setOk(false); } }, [fbPic, fbOk]);
  if (fbPic && fbOk) return <img ref={ref} className="logo-img" src={fbPic} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={() => setFbOk(false)} />;
  let host = ""; try { host = website ? new URL(website).hostname : ""; } catch {}
  if (!host || !ok) return <>{children}</>;
  return <img ref={ref} className="logo-img" src={`https://www.google.com/s2/favicons?domain=${host}&sz=128`} alt="" width={size} height={size} loading="lazy" onError={() => setOk(false)} onLoad={(e) => { if (e.currentTarget.naturalWidth < 32) setOk(false); }} />;
}
