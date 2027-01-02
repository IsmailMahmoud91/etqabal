import type { Rating, School } from "./types";
import areasJson from "@/data/generated/areas.json";
export const TYPE: Record<string, string> = { gov: "حكومي", exp: "رسمي لغات (تجريبي)", private: "خاص", lang: "لغات", intl: "دولي (إنترناشونال)", azhar: "أزهري" };
export const TYPE_HINT: Record<string, string> = { gov: "مدارس الدولة، المنهج المصري بالعربي", exp: "مدارس الدولة، والمواد العلمية بالإنجليزي", private: "المنهج المصري بالعربي بمصاريف", lang: "المنهج المصري والمواد العلمية بلغة أجنبية", intl: "مناهج أجنبية: بريطاني، أمريكي، IB وغيرها", azhar: "المنهج مع مواد شرعية وعربية" };
export const KIND: Record<string, string> = { school: "مدرسة", nursery: "حضانة", higher: "جامعة أو معهد" };
export const KINDS: Record<string, string> = { school: "المدارس", nursery: "الحضانات", higher: "الجامعات والمعاهد" };
export const STAGE: Record<string, string> = { nursery: "حضانة", kg: "رياض أطفال", primary: "ابتدائي", prep: "إعدادي", secondary: "ثانوي" };
export const CURR: Record<string, string> = { national: "المنهج الوطني", ig: "بريطاني", american: "أمريكي", ib: "IB", french: "فرنسي", german: "ألماني", canadian: "كندي", azhar: "أزهري", montessori: "مونتيسوري", japanese: "ياباني (توكاتسو)" };
export const GENDER: Record<string, string> = { boys: "بنين", girls: "بنات", mixed: "مشترك" };
export const STATUS: Record<string, string> = { reviewed: "راجعه فريقنا", auto: "متحقق آليًا", stale: "محتاجة تحديث" };
export const SOCIAL: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn", x: "X", tiktok: "TikTok" };
export const title = (s: Pick<School, "nameAr" | "nameEn">) => s.nameAr || s.nameEn || "";
export const monthAr = (d: string) => { const m = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]; const [y, mo, day] = d.split("-"); return `${day ? +day + " " : ""}${m[+mo - 1]} ${y}`; };
export const egp = (n: number, cur?: string) => n.toLocaleString("en-US") + " " + ({ EGP: "ج.م", GBP: "جنيه إسترليني", USD: "دولار", EUR: "يورو" }[cur || "EGP"] || cur);

// ---- Card / results helpers (derived only from what the record already says; nothing is guessed) ----

const AREA_LIST = areasJson as { slug: string; nameAr: string; city: string; wave: number }[];
const AREA_NAMES: Record<string, string> = Object.fromEntries(AREA_LIST.map((a) => [a.slug, a.nameAr]));
export const areaLabel = (slug: string) => AREA_NAMES[slug] || slug;
export const AREA_CITY: Record<string, string> = Object.fromEntries(AREA_LIST.map((a) => [a.slug, a.city]));
export const WAVE1: string[] = AREA_LIST.filter((a) => a.wave === 1).map((a) => a.slug);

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
export const stagesText = (s: Pick<School, "stages" | "grades">) => (s.grades ? `من ${s.grades.from} لـ ${s.grades.to}` : s.stages.length ? s.stages.map((x) => STAGE[x] || x).join(" · ") : null);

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
// Monogram colour: an index into the 5 tones, fixed by the record id so a place keeps its colour on every page.
export const TONES = 5;
export const toneOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES;
// The slim record cards, results and compare work on, so phones do not download every fee row and source of every place.
export type CardSchool = {
  tone: number; slug: string; nameAr: string | null; nameEn: string | null; kind: School["kind"]; type: School["type"]; gender: School["gender"]; curricula: string[]; area: string; city: string;
  lat: number | null; lng: number | null; phone: string | null; wa: string | null; website: string | null; adm: string | null; stages: string[]; stagesText: string | null;
  fee: FeeInfo | null; rating: Rating | null; preview?: string | null; fbPic?: string | null; status: School["status"]; checked: string; score: number;
};
export const slim = (s: School): CardSchool => ({
  tone: toneOf(s.id), slug: s.slug, nameAr: s.nameAr, nameEn: s.nameEn, kind: s.kind, type: s.type, gender: s.gender, curricula: s.curricula, area: s.area, city: AREA_CITY[s.area] || "", lat: s.lat, lng: s.lng,
  phone: s.phones[0] || null, wa: waNumber(s.phones), website: s.website, adm: s.admission?.url || null, stages: stageSet(s), stagesText: stagesText(s), fee: feeOf(s), rating: ratingOf(s),
  preview: s.preview || null, fbPic: s.fbPic || null, status: s.status, checked: s.checked, score: scoreOf(s),
});

// ---- Wire format of the slim record (data/cards.json and the "similar" rail on school pages) ----
// Short keys, and nothing that is empty or can be rebuilt: the city comes from the area, the WhatsApp number from the phone,
// the stages line from the stages, the Facebook picture from the page id. pack() and unpack() are exact inverses (checked at build).
const ST = "kpms", FB_PIC = /^https:\/\/graph\.facebook\.com\/([^/]+)\/picture\?type=large$/;
const stagesLine = (st: string[]) => (st.length ? st.map((x) => STAGE[x] || x).join(" · ") : null);
export type PackedCard = { s: string; a: string; c: number; t?: number; n?: string; e?: string; k?: "n" | "h"; y?: string; g?: string; u?: string[]; l?: [number, number]; p?: string; w?: string; o?: string; d?: string; st?: string; x?: string | 0; f?: [number, number, string, string?, string?]; r?: [number, number, string, string, string]; v?: string; b?: string; bu?: string; q?: string; h: string };
export function pack(c: CardSchool): PackedCard {
  const o: PackedCard = { s: c.slug, a: c.area, c: c.score, h: c.checked };
  if (c.tone) o.t = c.tone; if (c.nameAr) o.n = c.nameAr; if (c.nameEn) o.e = c.nameEn; if (c.kind !== "school") o.k = c.kind === "nursery" ? "n" : "h";
  if (c.type) o.y = c.type; if (c.gender) o.g = c.gender; if (c.curricula.length) o.u = c.curricula; if (c.lat != null && c.lng != null) o.l = [c.lat, c.lng];
  if (c.phone) o.p = c.phone; if (c.wa !== waNumber(c.phone ? [c.phone] : [])) o.w = c.wa || ""; if (c.website) o.o = c.website; if (c.adm) o.d = c.adm;
  if (c.stages.length) o.st = c.stages.map((x) => ST[ORDER.indexOf(x)]).join(""); if (c.stagesText !== stagesLine(c.stages)) o.x = c.stagesText || 0;
  if (c.fee) { o.f = [c.fee.min, c.fee.max, c.fee.src]; if (c.fee.cur !== "EGP" || c.fee.year) o.f.push(c.fee.cur); if (c.fee.year) o.f.push(c.fee.year); }
  if (c.rating) o.r = [c.rating.value, c.rating.count, c.rating.source, c.rating.url, c.rating.date];
  if (c.preview) o.v = c.preview; if (c.fbPic) { const m = c.fbPic.match(FB_PIC); if (m) o.b = m[1]; else o.bu = c.fbPic; } if (c.status !== "auto") o.q = c.status;
  return o;
}
export function unpack(o: PackedCard): CardSchool {
  const stages = [...(o.st || "")].map((x) => ORDER[ST.indexOf(x)]), phone = o.p || null;
  return {
    tone: o.t || 0, slug: o.s, nameAr: o.n || null, nameEn: o.e || null, kind: o.k === "n" ? "nursery" : o.k === "h" ? "higher" : "school", type: (o.y || null) as School["type"], gender: (o.g || null) as School["gender"],
    curricula: o.u || [], area: o.a, city: AREA_CITY[o.a] || "", lat: o.l ? o.l[0] : null, lng: o.l ? o.l[1] : null, phone, wa: o.w !== undefined ? o.w || null : waNumber(phone ? [phone] : []), website: o.o || null, adm: o.d || null,
    stages, stagesText: o.x !== undefined ? o.x || null : stagesLine(stages), fee: o.f ? { min: o.f[0], max: o.f[1], src: o.f[2], cur: o.f[3] || "EGP", ...(o.f[4] ? { year: o.f[4] } : {}) } : null,
    rating: o.r ? { value: o.r[0], count: o.r[1], source: o.r[2], url: o.r[3], date: o.r[4] } : null, preview: o.v || null, fbPic: o.b ? `https://graph.facebook.com/${o.b}/picture?type=large` : o.bu || null, status: (o.q || "auto") as School["status"], checked: o.h, score: o.c,
  };
}
