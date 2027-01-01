"use client";
import { useState } from "react";
// Card picture: the school's own link-preview image when its website has one, otherwise the map of the place.
export default function Thumb({ preview, fbPic, children }: { preview: string | null | undefined; fbPic?: string | null; children: React.ReactNode }) {
  const [ok, setOk] = useState(true); const [fbOk, setFbOk] = useState(true);
  if ((!preview || !ok) && fbPic && fbOk) return <div className="thumb thumb-logo" aria-hidden="true"><img src={fbPic} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFbOk(false)} /></div>;
  if (!preview || !ok) return <>{children}</>;
  return <div className="thumb" aria-hidden="true"><img src={preview} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setOk(false)} /></div>;
}
