import type { Rating, School } from "./types";
import areasJson from "@/data/areas.json";
export const TYPE: Record<string, string> = { gov: "حكومي", exp: "رسمي لغات (تجريبي)", private: "خاص", lang: "لغات", intl: "دولي (إنترناشونال)", azhar: "أزهري" };
export const KIND: Record<string, string> = { school: "مدرسة", nursery: "حضانة", higher: "جامعة أو معهد" };
export const KINDS: Record<string, string> = { school: "المدارس", nursery: "الحضانات", higher: "الجامعات والمعاهد" };
export const STAGE: Record<string, string> = { nursery: "حضانة", kg: "رياض أطفال", primary: "ابتدائي", prep: "إعدادي", secondary: "ثانوي" };
export const CURR: Record<string, string> = { national: "المنهج الوطني", ig: "بريطاني", american: "أمريكي", ib: "IB", french: "فرنسي", german: "ألماني", canadian: "كندي", azhar: "أزهري", montessori: "مونتيسوري", japanese: "ياباني (توكاتسو)" };
export const GENDER: Record<string, string> = { boys: "بنين", girls: "بنات", mixed: "مشترك" };
export const STATUS: Record<string, string> = { reviewed: "راجعه فريقنا", auto: "متحقق آليًا", stale: "محتاجة تحديث" };
export const SOCIAL: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn", x: "X", tiktok: "TikTok" };
export const title = (s: Pick<School, "nameAr" | "nameEn">) => s.nameAr || s.nameEn || "";
export const monthAr = (d: string) => { const m = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]; const [y, mo, day] = d.split("-"); return `${day ? +day + " " : ""}${m[+mo - 1]} ${y}`; };
export const egp = (n: number, cur?: string) => n.toLocaleString("en-US") + " " + (!cur || cur === "EGP" ? "ج.م" : cur === "GBP" ? "جنيه إسترليني" : cur);

// ---- Card / results helpers (derived only from what the record already says; nothing is guessed) ----

const AREA_NAMES: Record<string, string> = Object.fromEntries((areasJson as { slug: string; nameAr: string }[]).map((a) => [a.slug, a.nameAr]));
export const areaLabel = (slug: string) => AREA_NAMES[slug] || slug;
export const WAVE1: string[] = (areasJson as { slug: string; wave: number }[]).filter((a) => a.wave === 1).map((a) => a.slug);

export type FeeInfo = { min: number; max: number; cur: string; src: string; year?: string };
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export function feeOf(s: Pick<School, "fees" | "feeRange" | "website">): FeeInfo | null {
  if (s.feeRange) return { min: s.feeRange.min, max: s.feeRange.max, cur: s.feeRange.unit || "EGP", src: s.feeRange.source };
  if (!s.fees.length) return null;
  const cur = s.fees[0].currency || "EGP", same = s.fees.filter((f) => (f.currency || "EGP") === cur).map((f) => f.amount);
  const h = host(s.fees[0].sourceUrl), own = s.website ? host(s.website) : "";
  const years = [...new Set(s.fees.map((f) => f.year))];
  return { min: Math.min(...same), max: Math.max(...same), cur, src: own && h === own ? "موقع المدرسة" : /easyschools/.test(h) ? "EasySchools" : h || "المصدر", year: years.length === 1 && /\d{4}/.test(years[0]) ? years[0] : undefined };
}
const CUR: Record<string, string> = { EGP: "ج.م", GBP: "جنيه إسترليني", USD: "دولار", EUR: "يورو" };
export const curLabel = (c: string) => CUR[c] || c;
const short = (n: number) => { if (n < 1000) return `${n}`; if (n >= 1e6) return `${+(n / 1e6).toFixed(1)} مليون`; const k = n / 1000; return `${k >= 100 ? Math.round(k) : +k.toFixed(1)} ألف`; };
// "33 – 60 ألف ج.م": compact form for cards.
export function feeShort(f: FeeInfo) {
  if (f.min === f.max) return `${short(f.min)} ${curLabel(f.cur)}`;
  const a = short(f.min), b = short(f.max), unit = a.endsWith("ألف") && b.endsWith("ألف") ? " ألف" : "";
  if (unit) return `${a.replace(" ألف", "")} – ${b} ${curLabel(f.cur)}`;
  return /\D$/.test(a) === /\D$/.test(b) ? `${a} – ${b} ${curLabel(f.cur)}` : `${a} ${curLabel(f.cur)} – ${b} ${curLabel(f.cur)}`;
}
export const feeFull = (f: FeeInfo) => (f.min === f.max ? egp(f.min, f.cur) : `من ${f.min.toLocaleString("en-US")} لـ ${egp(f.max, f.cur)}`);

// Stages a place covers: the tags it already has, plus the span between its first and last grade when both are readable.
const ORDER = ["kg", "primary", "prep", "secondary"];
const stageIx = (t: string) => {
  const x = t.toLowerCase();
  if (/ثانوي|secondary|sixth|grade\s*1[0-2]|\bg1[0-2]|year\s*1[0-3]/.test(x)) return 3;
  if (/[إا]عدادي|prep\b|preparatory|grade\s*[7-9]\b|year\s*[7-9]\b/.test(x)) return 2;
  if (/ابتدائي|primary|grade\s*[1-6]\b|year\s*[1-6]\b/.test(x)) return 1;
  if (/رياض|حضانة|kg|nursery|pre|reception|\bps\b|\bfs/.test(x)) return 0;
  return -1;
};
export function stageSet(s: Pick<School, "stages" | "grades">): string[] {
  const set = new Set(s.stages.filter((x) => ORDER.includes(x)));
  if (s.grades) { const a = stageIx(s.grades.from), b = stageIx(s.grades.to); if (a >= 0 && b >= a) for (let i = a; i <= b; i++) set.add(ORDER[i]); }
  return ORDER.filter((x) => set.has(x));
}
export const stagesText = (s: Pick<School, "stages" | "grades">) => (s.grades ? `${s.grades.from} ← ${s.grades.to}` : s.stages.length ? s.stages.map((x) => STAGE[x] || x).join(" · ") : null);

export const telHref = (p: string) => `tel:${p.replace(/[^+\d]/g, "")}`;
// Egyptian mobile numbers only (010/011/012/015). Used for the WhatsApp shortcut; landlines and short numbers get none.
export function waNumber(phones: string[]): string | null {
  for (const p of phones) { const d = p.replace(/\D/g, "").replace(/^00/, "").replace(/^20(?=1[0125]\d{8}$)/, "0"); if (/^01[0125]\d{8}$/.test(d)) return `20${d.slice(1)}`; }
  return null;
}
export const BUDGETS: [string, string, number, number][] = [["b1", "لحد 20 ألف", 0, 20000], ["b2", "20 – 50 ألف", 20000, 50000], ["b3", "50 – 100 ألف", 50000, 100000], ["b4", "100 – 200 ألف", 100000, 200000], ["b5", "أكتر من 200 ألف", 200000, Infinity]];
export const inBudget = (fee: FeeInfo | null, b: string) => { const x = BUDGETS.find((y) => y[0] === b); return !!x && !!fee && fee.cur === "EGP" && fee.min > (x[2] || -1) && fee.min <= x[3]; };

// How much of the decision data a record has. Uses the data team's `completeness` when it exists.
export function scoreOf(s: School & { completeness?: number }): number {
  if (typeof s.completeness === "number") return s.completeness;
  return (s.fees.length || s.feeRange ? 3 : 0) + (s.phones.length ? 2 : 0) + (s.grades || s.stages.length ? 1 : 0) + (s.curricula.length ? 1 : 0) + (s.type ? 1 : 0) + (s.admission?.url ? 1 : 0) + (s.website ? 1 : 0) + (s.gender ? 1 : 0) + (s.lat != null ? 1 : 0) + (s.about ? 1 : 0);
}
// External rating: used only when it is a real number out of 5 with a count and a named source. Anything else is treated as absent.
export const ratingOf = (s: Pick<School, "rating">): Rating | null => { const r = s.rating; return r && typeof r.value === "number" && r.value > 0 && r.value <= 5 && r.count > 0 && !!r.source ? r : null; };
export const RATING_MIN = 10; // fewer ratings than this do not count for "top rated" lists and sorting
export const fmtRating = (v: number) => v.toFixed(1);
export const ratingCount = (n: number) => (n === 1 ? "تقييم واحد" : n === 2 ? "تقييمين" : n <= 10 ? `${n} تقييمات` : `${n.toLocaleString("en-US")} تقييم`);
// Top rated first: only ratings with enough votes are ranked (by value, then by count); everything else keeps its order after them.
export const byRating = <T extends { rating: Rating | null }>(a: T, b: T) => { const ok = (x: T) => (x.rating && x.rating.count >= RATING_MIN ? x.rating : null), ra = ok(a), rb = ok(b); return ra && rb ? rb.value - ra.value || rb.count - ra.count : ra ? -1 : rb ? 1 : 0; };
// The slim record cards, results and compare work on, so phones do not download every fee row and source of every place.
export type CardSchool = {
  id: string; slug: string; nameAr: string | null; nameEn: string | null; kind: School["kind"]; type: School["type"]; gender: School["gender"]; curricula: string[]; area: string;
  lat: number | null; lng: number | null; phone: string | null; wa: string | null; website: string | null; adm: string | null; stages: string[]; stagesText: string | null;
  fee: FeeInfo | null; rating: Rating | null; preview?: string | null; fbPic?: string | null; status: School["status"]; checked: string; score: number;
};
export const slim = (s: School): CardSchool => ({
  id: s.id, slug: s.slug, nameAr: s.nameAr, nameEn: s.nameEn, kind: s.kind, type: s.type, gender: s.gender, curricula: s.curricula, area: s.area, lat: s.lat, lng: s.lng,
  phone: s.phones[0] || null, wa: waNumber(s.phones), website: s.website, adm: s.admission?.url || null, stages: stageSet(s), stagesText: stagesText(s), fee: feeOf(s), rating: ratingOf(s),
  preview: s.preview || null, fbPic: s.fbPic || null, status: s.status, checked: s.checked, score: scoreOf(s),
});
