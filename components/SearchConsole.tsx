"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TYPE } from "@/lib/labels";
import { gradeFor, nextSchoolYear } from "@/lib/age";

const STAGES: [string, string][] = [["nursery", "حضانة"], ["kg", "رياض أطفال (KG)"], ["primary", "ابتدائي"], ["prep", "إعدادي"], ["secondary", "ثانوي"]];
export default function SearchConsole({ areas }: { areas: { slug: string; nameAr: string; count: number }[] }) {
  const router = useRouter();
  const [who, setWho] = useState<"child" | "self">("child");
  const [stage, setStage] = useState(""); const [type, setType] = useState(""); const [area, setArea] = useState(""); const [birth, setBirth] = useState(""); const [q, setQ] = useState("");
  const year = nextSchoolYear();
  const g = birth ? gradeFor(birth, year) : null;
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    const st = stage || g?.stage || "";
    if (who === "self") p.set("kind", "higher"); else if (st === "nursery") p.set("kind", "nursery"); else { p.set("kind", "school"); if (st) p.set("stage", st); }
    if (type && who === "child") p.set("type", type);
    if (area) p.set("area", area); if (q) p.set("q", q);
    router.push(`/schools/?${p}`);
  };
  return (
    <form className="console" onSubmit={go}>
      <div className="row">
        <span className="lbl" id="who">بتدوّر لمين؟</span>
        <div className="seg" role="group" aria-labelledby="who">
          <button type="button" aria-pressed={who === "child"} onClick={() => setWho("child")}>لابني أو بنتي</button>
          <button type="button" aria-pressed={who === "self"} onClick={() => setWho("self")}>لنفسي (جامعة أو معهد)</button>
        </div>
      </div>
      {who === "child" ? (
        <>
          <div className="row"><span className="lbl" id="st">المرحلة</span><div className="chips" role="group" aria-labelledby="st">{STAGES.map(([k, t]) => <button type="button" key={k} className="chip" aria-pressed={stage === k} onClick={() => setStage(stage === k ? "" : k)}>{t}</button>)}</div></div>
          <div className="row"><span className="lbl" id="ty">نوع التعليم</span><div className="chips" role="group" aria-labelledby="ty"><button type="button" className="chip" aria-pressed={type === ""} onClick={() => setType("")}>الكل</button>{Object.entries(TYPE).map(([k, t]) => <button type="button" key={k} className="chip" aria-pressed={type === k} onClick={() => setType(k)}>{t}</button>)}</div></div>
        </>
      ) : null}
      <div className="fields">
        <label><span>المنطقة</span><select value={area} onChange={(e) => setArea(e.target.value)}><option value="">كل المناطق</option>{areas.map((a) => <option key={a.slug} value={a.slug}>{a.nameAr} ({a.count})</option>)}</select></label>
        {who === "child" ? <label><span>تاريخ ميلاد الطفل (اختياري)</span><input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} /></label> : null}
        <label><span>اسم المكان (اختياري)</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثال: النيل" /></label>
        <button className="btn btn-primary go" type="submit">ابحث</button>
      </div>
      {who === "child" && birth ? <p className="hint" role="status">{g ? <>في سنة {year}/{year + 1} سنه في 1 أكتوبر يناسب <b>{g.label}</b> حسب القاعدة العامة. المدارس الخاصة والدولية ممكن تختلف، فاتأكد من المدرسة.</> : "التاريخ ده بره سن الحضانة والمدرسة."}</p> : null}
    </form>
  );
}
