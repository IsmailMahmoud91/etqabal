// Last stage of the data build: what a visitor may see.
// 1) placeholder e-mails out  2) old-format phone numbers made dialable, or removed  3) school type read from Ministry-style names
// 4) Sheikh Zayed split from October  5) records with nothing but a name are marked `bare` (no page, listed apart in search).
import { fold, EMAIL_RE } from "./lib-quality.mjs";

// The source fills empty e-mails with "nomail@<random>.com", and some clerks' addresses are repeated on dozens of schools.
const TYPO_DOMAIN = /@(yhoo|tahoo|hotmil|homail|gmial|gmil|yaho|hotmial)\.|@yahoo\.(coom|om|co|cm|con)$|@mail-?\.?em[o]?e?\.org$|@(hhh|kjk|lvng)/i;
const badEmail = (e, n) => !EMAIL_RE.test(e) || /^nomail/i.test(e) || /^www\./i.test(e) || TYPO_DOMAIN.test(e) || n >= 3;

// 7-digit Greater Cairo landlines got a leading 2 (Cairo) or 3 (Giza); 10-digit mobiles got a 4th digit in 2011.
// Checked on our own data: 99% of today's Cairo landlines start with 022 and 99% of Giza's with 023.
// Qalyubia mixes area codes 02 and 013, so its 7-digit numbers cannot be completed without guessing: they are removed.
const MOBILE = { "010": "0100", "011": "0111", "012": "0122", "014": "0114", "016": "0106", "017": "0127", "018": "0128", "019": "0109" };
export const isDialable = (p) => /^(01[0125]\d{8}|02[2-4]\d{7}|013\d{7}|1\d{4}|\+[1-9]\d{7,14}|0(4|5|6|8|9)\d{8})$/.test(p);
export function modernPhone(p, city) {
  if (isDialable(p)) return p;
  if (/^[2-9]\d{6}$/.test(p)) return city === "cairo" ? `022${p}` : city === "giza" ? `023${p}` : null;
  const m = /^(01\d)(\d{7})$/.exec(p); if (m && MOBILE[m[1]]) return MOBILE[m[1]] + m[2];
  return null;
}

// Ministry naming: stage letters (ع م = إعدادية مشتركة), "تعليم أساسي", "رقم 2", technical schools, martyrs' names.
const GOV_NAME = /تعليم اساس|اساسي|ابتدا|اعداد|ثانو|(^| )(ب|ع|ث|ص|م)( |$)|(^| )(ع|ب|ث)م( |$)|صناعي|تجاري|زراعي|للتكنولوجيا التطبيقيه|الشهيد|شهداء|المشتركه|بنين|بنات|رقم \d|(^| )\d{1,2}$|فصل واحد|مجتمعي|عزبه|كفر |منشاه|منشيه|عرب /;
const NOT_GOV = /خاص|لغات|دولي|سكول|كوليدج|كولدج|اكاديم|سانت|قبطي|راهبات|كليه|الماني|فرنسي|امريك|بريطان|انترناشونال|الازهر|معهد|مونتيسوري|كيدز|هاوس|[a-z]{4,}/;

const ZAYED = /(الشيخ|شيخ) ?زايد|(sh?ei?kh|shaikh|shikh|el) ?za[yi]e?d|بيفرلي هيلز|beverl?y hills/i;

export function publishPass(list, cityOf, { completeness }) {
  const Q = { emailsRemoved: 0, phonesModernised: 0, phonesRemoved: 0, typedFromMinistryName: 0, movedToZayed: 0, nurseryFeesRemoved: 0, bare: 0 };
  const mails = {}; for (const s of list) if (s.email) { const k = s.email.toLowerCase(); mails[k] = (mails[k] || 0) + 1; }
  for (const s of list) {
    if (s.email && badEmail(s.email, mails[s.email.toLowerCase()])) { s.email = null; Q.emailsRemoved++; }
    if (["october", "north-giza", "other-giza"].includes(s.area) && ZAYED.test(`${s.address || ""} ${s.nameAr || ""} ${s.nameEn || ""}`)) { s.area = "sheikh-zayed"; Q.movedToZayed++; }
    const city = cityOf[s.area], out = [];
    for (const p of s.phones) { const m = modernPhone(p, city); if (!m) { Q.phonesRemoved++; continue; } if (m !== p) Q.phonesModernised++; if (!out.includes(m)) out.push(m); }
    s.phones = out;
    if (s.nameAr) s.nameAr = s.nameAr.replace(/^(مدرسة|مدارس|حضانة) \1 /, "$1 ").replace(/\s+/g, " ").trim();
    const n = fold(s.nameAr || "");
    if (s.kind === "school" && !s.type && n && GOV_NAME.test(n) && !NOT_GOV.test(`${n} ${(s.nameEn || "").toLowerCase()}`) && !s.feeRange && !s.fees.length && !s.website && !s.curricula.some((c) => c !== "national")) { s.type = "gov"; s.typeAuto = true; Q.typedFromMinistryName++; }
    // Nursery figures under 3,000 a year are old monthly fees in the source, so as yearly fees they mislead.
    if (s.kind === "nursery" && s.feeRange && s.feeRange.min < 3000) { s.feeRange = null; Q.nurseryFeesRemoved++; }
    s.completeness = completeness(s);
    s.bare = !(s.phones.length || s.email || s.website || s.address || s.lat != null || s.fees.length || s.feeRange || s.admission || Object.values(s.social || {}).some(Boolean));
    if (s.bare) Q.bare++;
  }
  return Q;
}
