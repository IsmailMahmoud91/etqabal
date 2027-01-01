"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { AspectKey, Relation, ReviewDraft } from "@/lib/types";
import { ASPECTS, MAX_TEXT, MIN_TEXT, RELATION, REVIEWS_LIVE, REVIEW_STAGES, submitReview, validateReview, type ReviewErrors } from "@/lib/reviews";
import { Star } from "./Stars";

const WORD = ["", "ضعيف", "أقل من المتوسط", "متوسط", "كويس", "ممتاز"];
// Star rating as a native radio group: arrow keys move between stars, each star is a 44px touch target.
function StarInput({ name, legend, value, onChange, error, errId, small, first }: { name: string; legend: React.ReactNode; value: number; onChange: (n: number) => void; error?: string; errId?: string; small?: boolean; first?: React.Ref<HTMLInputElement> }) {
  return (
    <fieldset className={`stars-in${small ? " stars-sm" : ""}`}>
      <legend>{legend}</legend>
      <div className="stars-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= value ? "on" : undefined}>
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} ref={n === 1 ? first : undefined} aria-describedby={error ? errId : undefined} aria-invalid={error ? true : undefined} />
            <Star size={small ? 22 : 30} on={n <= value} /><span className="sr">{n} من 5: {WORD[n]}</span>
          </label>
        ))}
        <span className="stars-val" aria-hidden="true">{value ? `${value} من 5 · ${WORD[value]}` : small ? "" : "اختار عدد النجوم"}</span>
      </div>
      {error ? <p className="err" id={errId}>{error}</p> : null}
    </fieldset>
  );
}
const schoolYears = () => { const d = new Date(), y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return [0, 1, 2, 3, 4].map((i) => `${y - i}/${y - i + 1}`); };
type State = { rating: number; aspects: Partial<Record<AspectKey, number>>; relation: Relation | ""; schoolYear: string; stage: string; title: string; text: string; pros: string; cons: string; consent: boolean };
const EMPTY: State = { rating: 0, aspects: {}, relation: "", schoolYear: "", stage: "", title: "", text: "", pros: "", cons: "", consent: false };
const ORDER = ["rating", "relation", "schoolYear", "stage", "title", "text", "consent"] as const;

export default function ReviewForm({ slug, name, demo }: { slug: string; name: string; demo?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false); const [d, setD] = useState<State>(EMPTY); const [err, setErr] = useState<ReviewErrors>({});
  const [busy, setBusy] = useState(false); const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const firstRef = useRef<HTMLInputElement>(null), formRef = useRef<HTMLFormElement>(null), resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) firstRef.current?.focus(); }, [open]);
  useEffect(() => { if (result) resultRef.current?.focus(); }, [result]);
  const set = <K extends keyof State>(k: K, v: State[K]) => { setD((x) => ({ ...x, [k]: v })); setResult(null); if (k in err) setErr((e) => { const n = { ...e }; delete n[k as keyof ReviewErrors]; return n; }); };
  const eid = (k: string) => `${id}-${k}-err`;
  const bad = (k: keyof ReviewErrors) => (err[k] ? { "aria-invalid": true as const, "aria-describedby": eid(k) } : {});
  const msg = (k: keyof ReviewErrors) => (err[k] ? <p className="err" id={eid(k)}>{err[k]}</p> : null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setResult(null);
    const errors = validateReview(d); setErr(errors);
    const firstBad = ORDER.find((k) => errors[k]);
    if (firstBad) { (formRef.current?.querySelector(`[data-f="${firstBad}"] input, [data-f="${firstBad}"] select, [data-f="${firstBad}"] textarea`) as HTMLElement | null)?.focus(); return; }
    const draft: ReviewDraft = { slug, relation: d.relation as Relation, schoolYear: d.schoolYear, stage: d.stage, rating: d.rating, aspects: d.aspects, title: d.title.trim(), text: d.text.trim(), pros: d.pros.trim() || null, cons: d.cons.trim() || null, consent: true };
    setBusy(true);
    try { const r = await submitReview(draft); if (r.ok) { setResult({ ok: true, message: "تقييمك وصل. هيظهر هنا بعد المراجعة." }); setD(EMPTY); } else setResult({ ok: false, message: r.message }); }
    catch { setResult({ ok: false, message: "حصلت مشكلة وتقييمك ما اتبعتش. جرّب تاني." }); }
    setBusy(false);
  };
  if (!open) return <div className="rv-cta"><button type="button" className="btn btn-primary" aria-expanded={false} onClick={() => setOpen(true)}>اكتب تقييمك</button><span className="hint">ولي أمر، طالب أو خريج؟ تجربتك بتساعد غيرك يختار.</span></div>;
  const n = Object.keys(err).length, len = d.text.trim().length;
  return (
    <form className="rv-form" ref={formRef} onSubmit={submit} noValidate aria-labelledby={`${id}-h`}>
      <div className="rv-form-head"><h3 id={`${id}-h`}>اكتب تقييمك عن {name}</h3><button type="button" className="link" onClick={() => setOpen(false)}>اقفل</button></div>
      {!REVIEWS_LIVE ? <p className="rv-soon">{demo ? "صفحة تجريبية: " : ""}إرسال التقييمات لسه مش متفعّل. تقدر تجرّب النموذج، بس مفيش حاجة هتتبعت أو تتحفظ.</p> : null}
      <div data-f="rating"><StarInput name={`${id}-rating`} legend={<>تقييمك العام <span className="req">(مطلوب)</span></>} value={d.rating} onChange={(v) => set("rating", v)} error={err.rating} errId={eid("rating")} first={firstRef} /></div>
      <fieldset className="rv-aspects-in"><legend>قيّم كل جانب <small>(اختياري)</small></legend>
        <div className="rv-aspect-grid">{ASPECTS.map(([k, l]) => <StarInput key={k} small name={`${id}-a-${k}`} legend={l} value={d.aspects[k] || 0} onChange={(v) => set("aspects", { ...d.aspects, [k]: v })} />)}</div>
      </fieldset>
      <fieldset data-f="relation"><legend>علاقتك بالمكان <span className="req">(مطلوب)</span></legend>
        <div className="rv-radios">{(Object.keys(RELATION) as Relation[]).map((k) => <label key={k} className="check"><input type="radio" name={`${id}-rel`} checked={d.relation === k} onChange={() => set("relation", k)} {...bad("relation")} />{RELATION[k]}</label>)}</div>
        {msg("relation")}
      </fieldset>
      <div className="rv-two">
        <label className="field" data-f="schoolYear"><span>السنة الدراسية <span className="req">(مطلوب)</span></span><select value={d.schoolYear} onChange={(e) => set("schoolYear", e.target.value)} {...bad("schoolYear")}><option value="">اختار</option>{schoolYears().map((y) => <option key={y} value={y}>{y}</option>)}<option value="قبل كده">قبل كده</option></select>{msg("schoolYear")}</label>
        <label className="field" data-f="stage"><span>المرحلة <span className="req">(مطلوب)</span></span><select value={d.stage} onChange={(e) => set("stage", e.target.value)} {...bad("stage")}><option value="">اختار</option>{REVIEW_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}</select>{msg("stage")}</label>
      </div>
      <label className="field" data-f="title"><span>عنوان التقييم <span className="req">(مطلوب)</span></span><input type="text" value={d.title} maxLength={80} onChange={(e) => set("title", e.target.value)} placeholder="مثال: مدرسين كويسين والتواصل محتاج يتحسن" {...bad("title")} />{msg("title")}</label>
      <label className="field" data-f="text"><span>تجربتك <span className="req">(مطلوب، {MIN_TEXT} حرف على الأقل)</span></span><textarea rows={5} value={d.text} maxLength={MAX_TEXT} onChange={(e) => set("text", e.target.value)} aria-invalid={err.text ? true : undefined} aria-describedby={`${err.text ? eid("text") + " " : ""}${id}-count`} /><span className="rv-count" id={`${id}-count`}>{len < MIN_TEXT ? `${len} من ${MIN_TEXT} حرف على الأقل` : `${len} حرف`}</span>{msg("text")}</label>
      <div className="rv-two">
        <label className="field"><span>المميزات <small>(اختياري)</small></span><input type="text" value={d.pros} maxLength={200} onChange={(e) => set("pros", e.target.value)} /></label>
        <label className="field"><span>العيوب <small>(اختياري)</small></span><input type="text" value={d.cons} maxLength={200} onChange={(e) => set("cons", e.target.value)} /></label>
      </div>
      <div data-f="consent"><label className="check rv-consent"><input type="checkbox" checked={d.consent} onChange={(e) => set("consent", e.target.checked)} {...bad("consent")} /><span>أقرّ إن التقييم ده تجربة شخصية حقيقية ليّ أو لابني/بنتي مع {name}، ومفيهوش أسماء أشخاص أو ألفاظ مسيئة.</span></label>{msg("consent")}</div>
      {n ? <p className="err rv-errsum" role="alert">{n === 1 ? "فيه حاجة واحدة محتاجة تتصلّح" : n === 2 ? "فيه حاجتين محتاجين يتصلّحوا" : `فيه ${n} حاجات محتاجة تتصلّح`} قبل الإرسال.</p> : null}
      {result ? <div className={`rv-result${result.ok ? " ok" : ""}`} role="alert" tabIndex={-1} ref={resultRef}><b>{result.message}</b>{!result.ok && !REVIEWS_LIVE ? <span>اللي كتبته لسه قدامك في النموذج، ومش محفوظ في أي مكان. لو حابب تحتفظ بيه انسخه عندك.</span> : null}</div> : null}
      <div className="rv-submit"><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "بنبعت…" : "ابعت التقييم"}</button></div>
    </form>
  );
}
