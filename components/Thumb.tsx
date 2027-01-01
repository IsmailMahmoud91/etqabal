"use client";
import { useState } from "react";
// Card picture: the school's own link-preview image when its website has one, otherwise the map of the place.
export default function Thumb({ preview, children }: { preview: string | null | undefined; children: React.ReactNode }) {
  const [ok, setOk] = useState(true);
  if (!preview || !ok) return <>{children}</>;
  return <div className="thumb" aria-hidden="true"><img src={preview} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setOk(false)} /></div>;
}
