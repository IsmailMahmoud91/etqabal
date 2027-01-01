// Turns the raw EasySchools listing extract (facts only: names, district, type, levels, certificates, fee range)
// into curated records. No descriptions, review texts or images are taken. The only rating kept is the listing's own
// aggregate (average + number of ratings) from data/raw/easyschools-ratings.json, when that file exists; it is shown with its source.
// Quality rules applied here (they need the raw district/address, which build-data no longer sees):
//  - placeholder coordinates shared by unrelated rows are ignored;
//  - coordinates that contradict the stated district are dropped unless the address agrees with them;
//  - "القاهرة الجديدة" rows without coordinates are placed by the words in their address;
//  - kind and type come from the listing when it states them, otherwise from the name (typeAuto: true).
import fs from "node:fs";
import { areaHints, adjacent, OUTSIDE_RE, inCairo, boxArea, areaDist, classify, currency, feeOk, feeLineOk, junkReason, AZHAR_RE, RATING_MIN_COUNT } from "./lib-quality.mjs";
const root = new URL("..", import.meta.url).pathname;
const raw = JSON.parse(fs.readFileSync(root + "data/raw/easyschools-cairo.json", "utf8"));
const DATE = raw.fetched, rows = raw.rows;
const areas = JSON.parse(fs.readFileSync(root + "data/areas.json", "utf8"));
const profPath = root + "data/raw/easyschools-profiles.json";
const prof = new Map((fs.existsSync(profPath) ? JSON.parse(fs.readFileSync(profPath, "utf8")).rows : []).map((p) => [p.id, p]));
const nurPath = root + "data/raw/easyschools-nurseries.json";
const nraw = fs.existsSync(nurPath) ? JSON.parse(fs.readFileSync(nurPath, "utf8")) : { rows: [] };
// External ratings: { fetched, rows: [{ k: "s" | "n", id, rate, count }] }. Absent file = no ratings (no-op).
const ratePath = process.env.ES_RATINGS_FILE || root + "data/raw/easyschools-ratings.json"; // the env override is for tests only
const rraw = fs.existsSync(ratePath) ? JSON.parse(fs.readFileSync(ratePath, "utf8")) : { rows: [] };
const rates = new Map();
for (const x of rraw.rows || []) { const value = Math.round(+x.rate * 10) / 10, count = Math.trunc(+x.count); if (!(count >= RATING_MIN_COUNT) || !(value >= 1 && value <= 5) || !/^\d{4}-\d{2}-\d{2}$/.test(rraw.fetched || "")) continue; const k = `${x.k}:${x.id}`; if (!rates.has(k) || rates.get(k).count < count) rates.set(k, { value, count }); }
const ratingOf = (k, id, page) => { const r = rates.get(`${k}:${id}`); if (!r) return null; st.ratings++; return { value: r.value, count: r.count, source: "EasySchools", url: page, date: rraw.fetched }; };
const url = (u) => (u && /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u.trim()) ? u.trim() : u && /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(u.trim()) ? "https://" + u.trim() : null);
const st = { ratings: 0, placeholderCoords: 0, coordsContradictDistrict: 0, areaFromAddress: 0, areaByCoordsOverDistrict: 0, outsideCoverage: 0, newCairoRefined: {}, kindFixed: 0, typeConflict: 0, azharLabelIgnored: 0, typedFromName: 0, foreignFees: 0, feeRangesDropped: 0, feeLinesDropped: 0, districtOverruledByAddress: [], junk: {} };

// District (as the listing writes it) -> the areas it can mean; the first one is the default.
const D = [[/الرحاب/, ["rehab"]], [/مدينت[ىي]/, ["madinaty"]], [/الشروق/, ["shorouk"]], [/القاهرة الجديدة|التجمع/, ["fifth-settlement", "first-third-settlement", "rehab", "katameya"]], [/مدينة نصر/, ["nasr-city"]], [/مصر الجديدة/, ["heliopolis", "nozha-sheraton"]], [/النزهة|شيراتون/, ["nozha-sheraton"]], [/المعادي/, ["maadi"]], [/المقطم/, ["mokattam"]], [/القطامية/, ["katameya"]], [/بدر|العاصمة|المستقبل/, ["new-capital-badr"]], [/الزيتون|حدائق القبة|حمامات القبة/, ["zeitoun-kobba"]], [/عين شمس|المطرية/, ["ain-shams-matareya"]], [/شبرا|روض الفرج|الساحل/, ["shubra"]], [/حلوان|15 مايو|التبين/, ["helwan-15may"]], [/السلام|المرج|عزبة النخل|جسر السويس/, ["salam-marg"]], [/وسط البلد|عابدين|رمسيس|باب الشعرية|الظاهر|بولاق|الزمالك|غرب القاهرة/, ["downtown-zamalek"]], [/السيدة زينب|مصر القديمة|الخليفة|الحلمية الجديدة|منشية ناصر/, ["sayeda-old-cairo"]], [/البساتين|دار السلام/, ["basatin-dar-elsalam"]], [/الوايلي|عباسية|الزاوية الحمراء|الشرابية/, ["waily-abbasia"]]];
const NEW_CAIRO = /القاهرة الجديدة|التجمع/;
const NEAR = 2.5; // km: how far outside an area's approximate box a point may sit and still belong to it

// A coordinate pair carried by three or more differently named rows is the geocoder's fallback point, not a location.
const coordNames = new Map();
for (const x of [...prof.values(), ...nraw.rows]) { if (!x.lat) continue; const k = `${(+x.lat).toFixed(4)},${(+x.lng).toFixed(4)}`; (coordNames.get(k) || coordNames.set(k, new Set()).get(k)).add(x.slug || x.name || x.id); }
const placeholder = (lat, lng) => (coordNames.get(`${lat.toFixed(4)},${lng.toFixed(4)}`)?.size || 0) >= 3;

// Decides area and whether the coordinates can be trusted. Returns null when the place is outside the covered areas.
function place(dar, name, addr, latRaw, lngRaw) {
  const d = (dar || "").trim(), prim = D.find(([re]) => re.test(d))?.[1] || null, hints = areaHints(addr);
  let lat = +latRaw, lng = +lngRaw, geo = inCairo(lat, lng);
  if (geo && placeholder(lat, lng)) { geo = false; st.placeholderCoords++; }
  if (geo) {
    const A = boxArea(areas, lat, lng), keep = { lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
    if (!prim) return A ? { area: A, ...keep } : null;
    if (A && prim.includes(A)) return { area: A, ...keep };
    const H = hints.map((h) => [areaDist(areas, h, lat, lng), h]).filter(([dd]) => dd <= NEAR).sort((x, y) => x[0] - y[0]).map(([, h]) => h);
    if (H.length) { const area = A && H.includes(A) ? A : H[0]; if (!prim.includes(area)) st.areaByCoordsOverDistrict++; return { area, ...keep }; } // the address names an area the point sits in or beside
    const near = prim.map((a) => [areaDist(areas, a, lat, lng), a]).sort((x, y) => x[0] - y[0])[0];
    if (A && near[0] <= 6 && prim.some((a) => adjacent(a, A)) && !hints.some((h) => prim.includes(h))) { st.areaByCoordsOverDistrict++; return { area: A, ...keep }; } // neighbouring area, nothing in the address objects
    if (near[0] <= NEAR) return { area: near[1], ...keep };
    if (!A && OUTSIDE_RE.test(addr || "") && Math.min(...areas.map((a) => areaDist(areas, a.slug, lat, lng))) > 5) { st.outsideCoverage++; return null; }
    st.coordsContradictDistrict++;
  }
  if (!prim) return null;
  let area = prim[0];
  if (NEW_CAIRO.test(d)) { // the listing's "New Cairo" spans several of our areas: read the address (and the name for the unambiguous words)
    const nameHints = areaHints(name).filter((h) => ["rehab", "katameya", "first-third-settlement", "madinaty"].includes(h));
    const pick = [...hints, ...nameHints].find((h) => ["rehab", "madinaty", "shorouk", "first-third-settlement", "katameya", "new-capital-badr", "fifth-settlement"].includes(h));
    if (pick) { area = pick; if (pick !== "fifth-settlement") st.areaFromAddress++; }
    st.newCairoRefined[area] = (st.newCairoRefined[area] || 0) + 1;
  } else { const h = hints.find((x) => prim.includes(x)); if (h && h !== area) { area = h; st.areaFromAddress++; } }
  // The address names exactly one covered area and it is not one the district label can mean: the address is the more specific statement.
  if (hints.length === 1 && !prim.includes(hints[0]) && !(NEW_CAIRO.test(d) && area !== prim[0])) { st.areaFromAddress++; st.districtOverruledByAddress.push(`${name.trim().slice(0, 60)} | ${d} → ${hints[0]} | ${(addr || "").replace(/\s+/g, " ").trim().slice(0, 90)}`); area = hints[0]; }
  return { area, lat: null, lng: null };
}
const has = (a, re) => (a || []).some((x) => re.test(x));
const SCHOOL_WORD = /مدرس[ةه]|مدارس|\bschools?\b|college|كلي[ةه]|معهد|معاهد|ليسيه|lyc[eé]e/i, NURSERY_WORD = /حضان|nursery|nursry|pre-?\s?school|kindergarten|day ?care|رياض [أا]طفال|\bkg\b/i;
const junk = (rec) => { const why = junkReason(rec); if (why) st.junk[why] = (st.junk[why] || 0) + 1; return why; };
// Fee lines: EGP ones must be plausible yearly amounts; other currencies are kept with their currency and never mixed into the EGP range.
const feeLines = (list, page) => (list || []).filter((f) => f[0] && f[1] > 0).map((f) => ({ grade: f[0], amount: f[1], cur: currency(f[2]) })).filter((f) => { const ok = !!f.cur && feeLineOk({ amount: f.amount, currency: f.cur }); if (!ok) st.feeLinesDropped++; return ok; }).slice(0, 40)
  .map((f) => ({ grade: f.grade, amount: f.amount, ...(f.cur !== "EGP" ? { currency: f.cur } : {}), year: "السنة غير مذكورة", sourceUrl: page }));
const feeRange = (r) => { if (!(r.fmin > 0)) return null; if (currency(r.unit) !== "EGP") return null; if (!(feeOk(r.fmin) && feeOk(r.fmax) && r.fmax >= r.fmin)) { st.feeRangesDropped++; return null; } return { min: r.fmin, max: r.fmax, unit: "EGP", source: "EasySchools", updated: r.upd || "" }; };

const out = [];
for (const r of rows) {
  const p = prof.get(r.id) || {};
  if (!r.ar && !r.en) continue;
  const address = p.addrAr || p.addr || null;
  const loc = place(r.dar, `${r.ar || ""} ${r.en || ""}`, `${p.addrAr || ""} ${p.addr || ""}`, p.lat, p.lng); if (!loc) continue;
  const page = `https://www.easyschools.org/ar/schoolProfile/${encodeURI(r.slug || "")}`;
  const nm = `${r.ar || ""} ${/[\u0621-\u064A]/.test(r.en || "") ? "" : r.en || ""}`;
  // Type: the listing's own labels, which are noisy. A label is taken as a statement only when it is not contradicted:
  //  - "ازهري" counts when the name or the certificates also say Azhar (the Cairo American College row carries it by mistake);
  //  - "حكومي" together with "خاص" is no statement; "حكومي" with "لغات" means an experimental school only when the name says so.
  const gov = has(r.ty, /حكوم/), priv = has(r.ty, /^خاص$/), lang = has(r.ty, /لغات/);
  const azhar = has(r.ty, /زهر/) && (AZHAR_RE.test(nm) || has(r.cert, /زهر/));
  const expName = /تجريب|الرسمي[ةه]|رسمي[ةه] (لل)?لغات/.test(nm);
  let type = azhar ? "azhar" : has(r.ty, /دولي/) ? "intl" : gov ? (priv || (lang && !expName) ? null : expName ? "exp" : "gov") : lang ? "lang" : priv ? "private" : null;
  if (gov && !type) st.typeConflict++;
  if (has(r.ty, /زهر/) && !azhar) st.azharLabelIgnored++;
  let typeAuto = false;
  const stages = [["primary", /ابتدائ/], ["prep", /اعداد|إعداد/], ["secondary", /ثانو/]].filter(([, re]) => has(r.lv, re)).map(([k]) => k);
  const onlyNursery = r.lv.length > 0 && r.lv.every((x) => /حضانة|تمهيد/.test(x));
  let kind = onlyNursery ? "nursery" : "school";
  if (onlyNursery && SCHOOL_WORD.test(nm) && !NURSERY_WORD.test(nm)) { kind = "school"; st.kindFixed++; } // only the KG fees were listed, the place itself is a school
  if (!r.lv.length && NURSERY_WORD.test(nm) && !SCHOOL_WORD.test(nm.replace(/^\s*مدرس[ةه]\s+/, ""))) { kind = "nursery"; st.kindFixed++; }
  if (kind === "school" && AZHAR_RE.test(nm) && type !== "azhar") { type = "azhar"; typeAuto = true; }
  const curricula = [["national", /المصري/], ["ig", /بريطاني/], ["american", /امريك|أمريك/], ["french", /فرنس/], ["german", /لمان/], ["canadian", /كندي/], ["azhar", /زهر/], ["ib", /IB|بكالوريا/i]].filter(([, re]) => has(r.cert, re)).map(([k]) => k);
  if (kind === "school" && !type) { const g = classify({ name: r.ar || "", "name:en": /[\u0621-\u064A]/.test(r.en || "") ? "" : r.en || "" }); type = g.type || (curricula.some((c) => !["national", "azhar"].includes(c)) ? "intl" : null); typeAuto = !!type; if (type) st.typedFromName++; }
  const gender = has(r.gen, /^مختلط$/) ? "mixed" : has(r.gen, /^بنات$/) && !has(r.gen, /^ولاد$/) ? "girls" : has(r.gen, /^ولاد$/) && !has(r.gen, /^بنات$/) ? "boys" : null;
  const fees = feeLines(p.fees, page); if (fees.some((f) => f.currency)) st.foreignFees++;
  const rec = {
    slug: `es-${r.id}-${r.slug || ""}`, area: loc.area, kind, nameAr: (r.ar || "").trim() || null, nameEn: (r.en || "").trim() || null,
    type, typeAuto, stages, curricula, gender, district: (r.dar || "").trim(), features: (r.oth || []).slice(0, 10),
    feeRange: feeRange(r), lat: loc.lat, lng: loc.lng, address,
    phones: p.phone ? [p.phone] : [], email: p.email || null, website: url(p.web),
    social: { facebook: url(p.fb), instagram: url(p.ig), youtube: url(p.yt), linkedin: url(p.li) },
    admission: url(p.admUrl) ? { url: url(p.admUrl) } : null, fees,
    grades: has(r.lv, /حضانة|تمهيد/) && stages.length ? { from: "رياض أطفال", to: stages.includes("secondary") ? "ثانوي" : stages.includes("prep") ? "إعدادي" : "ابتدائي" } : null,
    sources: [{ name: "EasySchools", url: page, date: DATE }],
  };
  { const rt = ratingOf("s", r.id, page); if (rt) rec.rating = rt; }
  if (junk(rec)) continue;
  out.push(rec);
}
// Nurseries come from their own listing, which already carries contact details and coordinates.
let nur = 0;
for (const r of nraw.rows) {
  const name = (r.name || "").trim(); if (name.length < 3 || /test|تجربة/i.test(name) || /^[\d\s\p{P}]+$/u.test(name)) { st.junk.test = (st.junk.test || 0) + 1; continue; }
  const loc = place(r.dar, `${name} ${r.en || ""}`, r.addr || "", r.lat, r.lng); if (!loc) continue;
  const page = `https://www.easyschools.org/ar/nursery-profile/${encodeURI(r.slug || "")}`;
  const isAr = /[\u0621-\u064A]/.test(name);
  const rec = { slug: `esn-${r.id}-${r.slug || ""}`, area: loc.area, kind: "nursery", nameAr: isAr ? name : null, nameEn: isAr ? (r.en && !/[\u0621-\u064A]/.test(r.en) ? r.en : null) : name, district: (r.dar || "").trim(),
    lat: loc.lat, lng: loc.lng, address: r.addr && r.addr.length > 5 ? r.addr : null,
    phones: r.phone ? [r.phone] : [], email: r.email || null, website: url(r.web),
    social: { facebook: url(r.fb), instagram: url(r.ig), youtube: url(r.yt), linkedin: url(r.li) }, admission: url(r.admUrl) ? { url: url(r.admUrl) } : null, features: (r.oth || []).slice(0, 10),
    feeRange: feeRange(r), sources: [{ name: "EasySchools", url: page, date: nraw.fetched }] };
  { const rt = ratingOf("n", r.id, page); if (rt) rec.rating = rt; }
  if (junk(rec)) continue;
  out.push(rec); nur++;
}
fs.writeFileSync(root + "data/curated/zz-easyschools.json", JSON.stringify(out));
console.log(`easyschools: ${rows.length} school rows, ${nraw.rows.length} nursery rows -> ${out.length} records in our areas (${nur} nurseries)`);
// Counters of what this import cleaned, kept next to the data so the quality report can be rebuilt without the raw files.
fs.writeFileSync(root + "data/easyschools-import-stats.json", JSON.stringify({ rows: { schools: rows.length, nurseries: nraw.rows.length }, records: out.length, ...st }, null, 1) + "\n");
console.log("quality:", JSON.stringify(st));
