import { isDialable } from "./publish-pass.mjs";
// Fails the build when a record breaks the data rules (CI gate).
import fs from "node:fs";
import { sameLocality, inGreaterCairo, GC_BOUNDS, plainName, km, areaDist, isArabic, PHONE_RE, EMAIL_RE, JUNK_EMAIL, cleanUrl, cleanSocial, networkOf, siteHost, NOT_OWN_SITE, FEE_MIN, FEE_MAX, FOREIGN_FEE_MIN, FOREIGN_FEE_MAX, feeOk, feeLineOk, junkReason, AZHAR_RE, nameKey, sameCoreConflict, completeness, FIELDS, ratingOk, RATING_MIN_COUNT, EASYSCHOOLS_RATING_MIN_COUNT, isCategoryFee, CATEGORY_FEE_NOTE } from "./lib-quality.mjs";
const root = new URL("..", import.meta.url).pathname;
const schools = JSON.parse(fs.readFileSync(root + "data/generated/schools.json", "utf8"));
const areaList = JSON.parse(fs.readFileSync(root + "data/generated/areas.json", "utf8")); // data/areas.json + data/areas-gc.json, merged by build-data
const cityList = JSON.parse(fs.readFileSync(root + "data/cities.json", "utf8")), cities = new Set(cityList.map((c) => c.slug));
const handMade = JSON.parse(fs.readFileSync(root + "data/areas.json", "utf8"));
const stats = JSON.parse(fs.readFileSync(root + "data/generated/stats.json", "utf8"));
const areas = new Set(areaList.map((a) => a.slug));
const boxed = new Set(areaList.filter((a) => a.boxes.length).map((a) => a.slug)), cityOf = Object.fromEntries(areaList.map((a) => [a.slug, a.city]));
const TYPES = new Set(["gov", "exp", "private", "lang", "intl", "azhar", null]);
const KINDS = new Set(["school", "nursery", "higher"]);
const SOCIAL = new Set(["facebook", "instagram", "youtube", "linkedin"]);
const errs = [], slugs = new Set(), ids = new Set();
let prev = 101;
for (const s of schools) {
  const e = (m) => errs.push(`${s.slug}: ${m}`);
  if (!s.nameAr && !s.nameEn) e("no name");
  if (slugs.has(s.slug)) e("duplicate slug"); slugs.add(s.slug);
  if (ids.has(s.id)) e("duplicate id"); ids.add(s.id);
  if (!/^[a-z0-9-]+$/.test(s.slug)) e("bad slug");
  if (!areas.has(s.area)) e(`unknown area ${s.area}`);
  if (!KINDS.has(s.kind)) e(`bad kind ${s.kind}`);
  if (!TYPES.has(s.type ?? null)) e(`bad type ${s.type}`);
  if (!s.sources?.length) e("no source: every record needs at least one source");
  for (const x of s.sources || []) if (!/^https?:\/\//.test(x.url) || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) e("source needs url and date");
  if (new Set((s.sources || []).map((x) => x.url)).size !== (s.sources || []).length) e("the same source is listed twice");
  for (const f of s.fees || []) if (!(f.amount > 0) || !f.grade || !f.year || !/^https?:\/\//.test(f.sourceUrl || "")) e("fee needs amount, grade, year and sourceUrl");
  if (s.lat != null && !inGreaterCairo(s.lat, s.lng)) e(`coordinates outside Greater Cairo (lat ${GC_BOUNDS.s}-${GC_BOUNDS.n}, lng ${GC_BOUNDS.w}-${GC_BOUNDS.e})`);
  for (const u of [s.website, ...Object.values(s.social || {})]) if (u && !/^https?:\/\//.test(u)) e(`bad url ${u}`);

  // ── quality rules ──
  // names: a real place a parent can apply to
  { const why = junkReason(s); if (why) e(`not an education place or junk name (${why})`); }
  if (s.nameEn && isArabic(s.nameEn)) e("Arabic name in the English slot");
  // coordinates must agree with the area (boxes are approximate, so 3 km of slack); an area generated from a district has no boxes, so no check
  if ((s.lat == null) !== (s.lng == null)) e("lat and lng must come together");
  if (s.lat != null && boxed.has(s.area) && areaDist(areaList, s.area, s.lat, s.lng) > 3) e(`coordinates are ${areaDist(areaList, s.area, s.lat, s.lng).toFixed(1)} km away from area ${s.area}`);
  // phones: normalised, no repeats
  for (const p of s.phones || []) if (!PHONE_RE.test(p)) e(`phone not normalised: ${p}`);
  if (new Set(s.phones || []).size !== (s.phones || []).length) e("phone repeated inside the record");
  if (s.phones.some((p) => !isDialable(p))) e("a phone number that cannot be dialled today");
  if (/^(nomail|www\.)/i.test(s.email || "")) e("placeholder email");
  if (typeof s.bare !== "boolean") e("bare must be true or false");
  // email
  if (s.email && (!EMAIL_RE.test(s.email) || JUNK_EMAIL.test(s.email))) e(`bad email ${s.email}`);
  // links: the website is the place's own site, social links are its own pages in the right slot
  if (s.website && (!cleanUrl(s.website) || networkOf(s.website) || NOT_OWN_SITE.test(siteHost(s.website)))) e(`website is a social link or not the place's own site: ${s.website}`);
  for (const [k, v] of Object.entries(s.social || {})) { if (!v) continue; if (!SOCIAL.has(k)) e(`unknown social network ${k}`); else if (cleanSocial(k, v) !== v) e(`social link is a share/post/group link or not canonical: ${v}`); }
  if (s.admission?.url && (!cleanUrl(s.admission.url) || networkOf(s.admission.url) || NOT_OWN_SITE.test(siteHost(s.admission.url)))) e(`admission link is not an admission page: ${s.admission.url}`);
  // fees: plausible yearly EGP amounts only; other currencies must say so
  for (const f of s.fees || []) { if (f.currency && !/^[A-Z]{3}$/.test(f.currency)) e(`bad fee currency ${f.currency}`); if (!feeLineOk(f)) e(`absurd fee: ${f.amount} ${f.currency || "EGP"} (allowed ${FEE_MIN}-${FEE_MAX} EGP, ${FOREIGN_FEE_MIN}-${FOREIGN_FEE_MAX} in a foreign currency)`); }
  if (s.feeRange && !(s.feeRange.unit === "EGP" && feeOk(s.feeRange.min) && feeOk(s.feeRange.max) && s.feeRange.min <= s.feeRange.max)) e(`fee range is absurd or reversed: ${s.feeRange.min}-${s.feeRange.max} ${s.feeRange.unit}`);
  // category fees (ministerial decree): only on schools with a stated type, and the decree's source must be listed on the record
  for (const f of s.fees || []) if (isCategoryFee(f)) { if (s.kind !== "school" || !s.type || s.typeAuto) e("a category fee needs a school whose type a source stated"); if (!s.sources.some((x) => x.url === f.sourceUrl)) e("a category fee must list its decree source among the record's sources"); if (!/قرار/.test(f.note.slice(CATEGORY_FEE_NOTE.length))) e("a category fee note must name the decree"); }
  // kind / type
  if (typeof s.typeAuto !== "boolean") e("typeAuto must be true or false");
  if (!s.type && s.typeAuto) e("typeAuto without a type");
  if (s.kind === "nursery" && (s.stages || []).length) e("a nursery cannot have school stages");
  if (s.kind !== "school" && s.type && s.typeAuto) e("an inferred type is only allowed on schools");
  if (s.kind === "school" && AZHAR_RE.test(`${s.nameAr || ""} ${s.nameEn || ""}`) && s.type !== "azhar") e("an Azhar institute must have type azhar");
  // external rating: optional; when present it is a 1-5 average from at least 5 raters with its source, page and date, and never our own
  if (s.rating != null) {
    const r = s.rating;
    if (!ratingOk(r)) e(`bad rating: needs value 1-5, integer count >= ${RATING_MIN_COUNT}, source, url and date (${JSON.stringify(r)})`);
    else { if (Math.round(r.value * 10) / 10 !== r.value) e("rating value must have one decimal at most"); if (r.date > new Date().toISOString().slice(0, 10)) e("rating date is in the future"); if (/etqabal|اتقبل/i.test(r.source)) e("rating must name the external source"); if (r.source === "EasySchools" && r.count < EASYSCHOOLS_RATING_MIN_COUNT) e(`an EasySchools rating needs at least ${EASYSCHOOLS_RATING_MIN_COUNT} raters (the listing seeds about 25 per page), got ${r.count}`); if (r.source === "EasySchools" && !(/^https:\/\/www\.easyschools\.org\//.test(r.url) && s.sources.some((x) => x.name === "EasySchools"))) e("an EasySchools rating must link to the EasySchools page and the record must list EasySchools as a source"); }
  }
  // completeness: present, correct, and the list is sorted by it
  if (!Number.isInteger(s.completeness) || s.completeness < 0 || s.completeness > 100) e("completeness must be an integer 0-100");
  else { if (s.completeness !== completeness(s)) e(`completeness ${s.completeness} does not match the fields (${completeness(s)})`); if (s.completeness > prev) e("list is not sorted by completeness"); prev = s.completeness; }
}
// Duplicates: the same name, kind and area twice is one place (unless both are mapped more than 1 km apart,
// or the two names disagree on gender / stage / shift / type, which makes them branches or sections).
// Inside an "other districts" area the district must match too (sameLocality).
{
  const byName = new Map();
  for (const s of schools) for (const n of new Set([s.nameAr, s.nameEn].filter(Boolean).map(plainName))) { const k = `${s.kind}|${s.area}|${n}`; (byName.get(k) || byName.set(k, []).get(k)).push(s); }
  const seen = new Set();
  for (const [k, l] of byName) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], d = km(a, b), pair = `${a.id}|${b.id}`;
    if (a === b || seen.has(pair) || (d != null && d > 1) || !sameLocality(a, b)) continue;
    const ka = [a.nameAr, a.nameEn].filter(Boolean).map((n) => nameKey(n, a.area)), kb = [b.nameAr, b.nameEn].filter(Boolean).map((n) => nameKey(n, b.area));
    if (ka.some((x) => kb.some((y) => sameCoreConflict(x, y)))) continue;
    seen.add(pair); errs.push(`${a.slug} and ${b.slug}: duplicate records (${k.split("|")[2]})`);
  }
}
// areas and cities: unique ASCII slugs, every area in a known city, the hand-made list carried over untouched
{
  const seenA = new Set();
  for (const a of areaList) {
    if (!/^[a-z0-9-]+$/.test(a.slug || "")) errs.push(`area ${a.slug}: slug must be lower-case ASCII`);
    if (seenA.has(a.slug)) errs.push(`area ${a.slug}: listed twice`); seenA.add(a.slug);
    if (!a.nameAr || !String(a.nameAr).trim()) errs.push(`area ${a.slug}: no Arabic name`);
    if (!cities.has(a.city)) errs.push(`area ${a.slug}: city "${a.city}" is not in data/cities.json`);
    if (!Array.isArray(a.boxes) || a.boxes.some((b) => !Array.isArray(b) || b.length !== 4 || b.some((x) => typeof x !== "number"))) errs.push(`area ${a.slug}: boxes must be a list of [south, west, north, east]`);
  }
  if (new Set(cityList.map((c) => c.slug)).size !== cityList.length || cityList.some((c) => !/^[a-z0-9-]+$/.test(c.slug || "") || !c.nameAr)) errs.push("cities.json: every city needs a unique ASCII slug and an Arabic name");
  if (JSON.stringify(areaList.slice(0, handMade.length)) !== JSON.stringify(handMade)) errs.push("generated/areas.json must start with data/areas.json exactly as it is");
}
// stats.json must carry the coverage table the site and the quality report read
{
  const c = stats.coverage;
  if (!c || !c.overall || !c.perKind || !c.perArea || !c.perCity || !stats.perCity) errs.push("stats.json: coverage or perCity is missing");
  else {
    for (const a of areas) if (!c.perArea[a]) errs.push(`stats.json: no coverage for area ${a}`);
    for (const k of KINDS) if (!c.perKind[k]) errs.push(`stats.json: no coverage for kind ${k}`);
    for (const ci of cities) { const n = schools.filter((s) => cityOf[s.area] === ci).length; if (stats.perCity[ci] !== n || c.perCity[ci]?.records !== n) errs.push(`stats.json: perCity.${ci} does not match schools.json (${n})`); }
    if (Object.values(stats.perCity).reduce((t, n) => t + n, 0) !== schools.length) errs.push("stats.json: perCity does not add up to the total");
    for (const f of Object.keys(FIELDS)) if (!(f in c.overall)) errs.push(`stats.json: coverage lacks field ${f}`);
    if (c.overall.records !== schools.length || stats.total !== schools.length) errs.push("stats.json: totals do not match schools.json");
  }
}
if (errs.length) { console.error(errs.slice(0, 200).join("\n")); console.error(`${errs.length} problems`); process.exit(1); }
console.log(`data ok: ${schools.length} records`);
