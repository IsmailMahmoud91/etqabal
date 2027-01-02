"use client";
import { useEffect, useRef, useState } from "react";
// Card cover: the school's own link-preview picture when its website has one, otherwise the drawing passed as children.
export default function Thumb({ preview, children }: { preview: string | null | undefined; children: React.ReactNode }) {
  const [ok, setOk] = useState(true); const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = ref.current; if (el && el.complete && !el.naturalWidth) setOk(false); }, []);
  if (!preview || !ok) return <>{children}</>;
  return <img ref={ref} className="cover-img" src={preview} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setOk(false)} />;
}
