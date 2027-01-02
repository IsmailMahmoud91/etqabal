// Builds data/generated/schools.json from the raw OpenStreetMap extract plus hand-curated records.
// Rule: nothing is invented. A field with no source stays empty and shows on the site as "needs update".
// Quality steps (all counted in data/generated/quality.json):
//   1. duplicates are merged by name in both languages + distance/area + shared phone or website (see matchPair);
//   2. junk and non-education entries are dropped, bad phones/links/emails/fees are removed field by field;
//   3. kind and type are corrected from evidence in the name (typeAuto stays true when the type is inferred);
//   4. every record gets a completeness score and the list is sorted by it.
import fs from "node:fs";
import { publishPass } from "./publish-pass.mjs";
import { sameLocality, fold, plainName, km, boxArea, areaDist, isArabic, normPhones, LEGACY_PHONE, cleanLinks, cleanEmail, siteHost, NOT_OWN_SITE, networkOf, feeOk, feeLineOk, junkReason, classify, AZHAR_RE, nameKey, compareKeys, sameCoreConflict, typeClassOf, FIELDS, completeness, ratingOk, betterRating, CATEGORY_FEE_NOTE } from "./lib-quality.mjs";
const root = new URL("..", import.meta.url).pathname;
const rd = (p) => JSON.parse(fs.readFileSync(root + p, "utf8"));
// Areas: the hand-made Cairo ones (data/areas.json, with boxes) + the districts the Greater Cairo import generated (data/areas-gc.json, no boxes).
const cities = rd("data/cities.json");
const gcAreas = fs.existsSync(root + "data/areas-gc.json") ? rd("data/areas-gc.json").map((a) => (a.slug === "october" ? { ...a, nameAr: "6 أكتوبر", nameEn: "6th of October" } : a)) : [];
const areas = [...rd("data/areas.json"), ...gcAreas];
{ const seenA = new Set(); for (const a of areas) { if (seenA.has(a.slug)) throw new Error(`area slug listed twice: ${a.slug}`); seenA.add(a.slug); if (!cities.some((c) => c.slug === a.city)) throw new Error(`area ${a.slug}: unknown city ${a.city}`); } }
const cityOf = Object.fromEntries(areas.map((a) => [a.slug, a.city]));
const osm = rd("data/raw/osm-cairo.json");
const osmDate = (osm.osm3s?.timestamp_osm_base || "").slice(0, 10);
const curatedDir = root + "data/curated/";
const curated = fs.readdirSync(curatedDir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => JSON.parse(fs.readFileSync(curatedDir + f, "utf8")));
// Hand-checked exceptions that no general rule can express (each with its reason).
const overrides = fs.existsSync(root + "data/quality-overrides.json") ? rd("data/quality-overrides.json") : { drop: [] };
const dropIds = new Map((overrides.drop || []).map((d) => [d.id, d.reason]));

const Q = { input: { osmElements: osm.elements.length, curated: curated.length }, merged: { total: 0, byRule: {}, crossSource: 0, sameSource: 0 }, dropped: { total: 0, byReason: {} }, fields: { phonesNormalised: 0, phonesDropped: 0, phonesDeduped: 0, legacyPhones: 0, emailsDropped: 0, emailsFixed: 0, websiteMovedToSocial: 0, websiteDropped: 0, socialDropped: 0, socialMoved: 0, socialCleaned: 0, admissionLinksDropped: 0, feeLinesDropped: 0, feeRangesDropped: 0, arabicNameInEnglishSlot: 0 }, reclassified: { kind: {}, type: {}, typedFromName: 0, typedFromCurricula: 0, azharFromName: 0 }, examples: { merged: [], dropped: [], reclassified: [] } };
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const drop = (rec, why) => { Q.dropped.total++; bump(Q.dropped.byReason, why); if (Q.examples.dropped.length < 60) Q.examples.dropped.push(`${why}: ${rec.nameAr || rec.nameEn}`); };

const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const clean = (u) => (u ? (/^https?:\/\//.test(u) ? u : "https://" + u) : null);
const skip = /^(u\.? ?c\.? ?mas|uc ?math|يو سى ماس|miss english|nursery|school|مدرسة|حضانة)$/i;
const empty = (v) => v === null || v === undefined || (Array.isArray(v) && !v.length);
const union = (a, b) => [...new Set([...(a || []), ...(b || [])])];
const label = (s) => `${s.nameAr || s.nameEn}${s.nameAr && s.nameEn && !isArabic(s.nameEn) ? ` / ${s.nameEn}` : ""}`;
const srcOf = (s) => [...new Set(s.sources.map((x) => (x.name === "OpenStreetMap" ? "OSM" : x.name === "EasySchools" ? "EasySchools" : /البريطاني/.test(x.name) ? "British Council" : "رسمي")))];

// ── matching ────────────────────────────────────────────────────────────────
// Every record keeps, while building, the keys of all the names it has been seen under (_keys), its phones and its site.
const out = [];
function prep(s) {
  const names = [...new Set([s.nameAr, s.nameEn, ...(s._names || [])].filter(Boolean).map((n) => n.trim()))];
  s._names = names; s._keys = names.map((n) => nameKey(n, s.area)).filter((k) => k.seq.length); s._keysP = names.map((n) => nameKey(n, null)).filter((k) => k.seq.length);
  s._phones = normPhones(s.phones).phones.filter((p) => p.length > 5);
  const h = s.website ? siteHost(clean(s.website)) : ""; s._site = h && !networkOf(clean(s.website)) && !NOT_OWN_SITE.test(h) && !/wixsite|blogspot|weebly|sites\.google/.test(h) ? h : "";
  return s;
}
// Type class a record counts as when its name does not say: the type a source stated, never one guessed from the name.
const effClass = (k, r) => k.tclass || (r._typeFromName ? "" : typeClassOf(r));
const isOsm = (r) => (r.id || "").startsWith("osm-"); // its coordinates were mapped on the ground, not geocoded by a listing
// Returns { score, rule } when a and b are the same place, otherwise null. Higher score = stronger evidence.
//  - same name (after dropping generic words, acronyms and the area's own name) and no conflict in gender / stage / track / shift / type;
//  - both have coordinates: within 1 km (0.7 km for two OpenStreetMap objects); one has none: same area;
//  - a name that is only more specific on one side (adds a gender, a stage or a type) needs the two to be within 300 m
//    (or, for gender/stage, to share a phone); boys and girls branches, shifts and sections of different types are never merged.
function matchPair(a, b, crossArea) {
  if ((a.kind === "higher") !== (b.kind === "higher")) return null;
  const d = km(a, b), sameArea = sameLocality(a, b);
  // Cheap way out first (this runs for every pair of records): two places in different areas can only be one place when both are
  // mapped within 1 km of each other, or when one has no coordinates and the area of exactly one of them was only guessed from text.
  // Every rule below already requires one of these, so this changes no result; it only skips the name comparison.
  if (!sameArea && !(d != null && d <= 1) && !(crossArea && d == null && !!a._loose !== !!b._loose)) return null;
  const sharedPhone = a._phones.some((p) => b._phones.includes(p)), sharedSite = !!a._site && a._site === b._site;
  const close = d != null && d <= 0.3;
  const phoneEvid = sharedPhone && (d != null ? d <= 0.3 : sameArea);
  const limit = isOsm(a) && isOsm(b) ? 0.7 : 1;
  let best = null;
  const take = (score, rule, weak = false) => { if (!best || score > best.score) best = { score, rule, d, weak }; };
  const KA = sameArea ? a._keys : a._keysP, KB = sameArea ? b._keys : b._keysP;
  for (const ka of KA) for (const kb of KB) if (sameCoreConflict(ka, kb)) return null;
  for (const ka of KA) for (const kb of KB) {
    const c = compareKeys(ka, kb); if (!c || !c.strong) continue;
    if (a.kind !== b.kind) { // a school and a nursery entry are one place only when the "nursery" entry simply carries the school's name (its KG classes)
      const nk = a.kind === "nursery" ? ka : kb; if (nk.nursery || !c.ordered || c.soft) continue;
    }
    let gap = c.typeGap;
    if (gap) { const ea = effClass(ka, a), eb = effClass(kb, b); if (ea === eb) gap = false; else if (ea && eb) continue; } // "New Horizon School" (listed as international) = "New Horizon International School", but never = "New Horizon Language School"
    const bothNursery = a.kind === "nursery" && b.kind === "nursery";
    const shared = Math.round(c.jac * (ka.seq.length + kb.seq.length) / (1 + c.jac));
    if (c.ordered || c.set) {
      if (!c.soft && !gap) {
        if (d != null) { if (d <= limit) take(90 - d, `same name, within ${limit} km`); else if (ka.raw === kb.raw && sameArea && !(isOsm(a) && isOsm(b)) && (d <= 3 || (isOsm(a) !== isOsm(b) && !bothNursery))) take(60, "identical full name, same area (a listing's geocoding differs from the map)"); }
        else if (sameArea) { if (c.ordered) take(80, "same name, same area"); else if (!bothNursery) take(70, "same name words, same area"); else if (sharedPhone || sharedSite) take(72, "same name words + shared phone/site"); }
        else if (crossArea && c.ordered && Math.min(ka.seq.length, kb.seq.length) >= 2 && !bothNursery && !!a._loose !== !!b._loose) take(40, "same name, area of one record was only guessed from text");
      } else if (close) take(78 - d, "same name (one side more specific), within 300 m", true);
      else if (!gap && phoneEvid) take(72, "same name (one side adds gender/stage) + shared phone", true);
    } else if (close && shared >= 2 && (c.sub || c.jac >= 0.5)) take(65, "overlapping name, within 300 m", true);
  }
  return best;
}
// While records arrive one by one only certain matches are taken; the weaker ones (flagged weak) wait for step 4,
// where all candidates of a record are known and an ambiguous one can be left alone.
function findMatch(inc) {
  let best = null, ties = 0;
  for (const s of out) {
    const m = matchPair(s, inc, true); if (!m || m.weak) continue;
    if (!best || m.score > best.m.score) { best = { s, m }; ties = 1; } else if (m.score === best.m.score) ties++;
  }
  if (best && best.m.score === 40 && ties > 1) return null; // ambiguous cross-area match: leave alone
  return best;
}
function noteMerge(base, inc, m) {
  Q.merged.total++; bump(Q.merged.byRule, m.rule);
  const sa = srcOf(base), sb = srcOf(inc);
  if (sa.some((x) => !sb.includes(x)) || sb.some((x) => !sa.includes(x))) Q.merged.crossSource++; else Q.merged.sameSource++;
  Q.examples.merged.push({ rule: m.rule, km: m.d == null ? null : +m.d.toFixed(2), kept: `${label(base)} [${sa.join("+")}, ${base.area}]`, absorbed: `${label(inc)} [${sb.join("+")}, ${inc.area}]` });
}
// Fill the blanks of base from other (used when two records of equal standing turn out to be one place).
function fillFrom(base, other) {
  for (const k of ["nameAr", "nameEn", "website", "email", "address", "lat", "lng", "grades", "admission", "about", "gender", "district", "feeRange"]) if (empty(base[k]) && !empty(other[k])) { base[k] = other[k]; if (k === "lat") base.lng = other.lng; }
  if (!base.type && other.type) { base.type = other.type; base.typeAuto = other.typeAuto; base._typeFromName = other._typeFromName; }
  for (const k of ["phones", "stages", "curricula", "features"]) base[k] = union(base[k], other[k]);
  if (!base.fees?.length && other.fees?.length) base.fees = other.fees;
  base.social = { ...Object.fromEntries(Object.entries(other.social || {}).filter(([, v]) => v)), ...Object.fromEntries(Object.entries(base.social || {}).filter(([, v]) => v)) };
  for (const x of other.sources) if (!base.sources.some((y) => y.url === x.url)) base.sources.push(x);
  base.rating = betterRating(base.rating, other.rating);
  base._names = union(base._names, other._names);
}

// ── 1. OpenStreetMap ────────────────────────────────────────────────────────
for (const e of osm.elements) {
  const t = e.tags || {};
  const nameAr = t["name:ar"] || (/[\u0621-\u064A]/.test(t.name || "") ? t.name : null);
  const nameEn = t["name:en"] || (/^[\x20-\x7E]+$/.test(t.name || "") ? t.name : null);
  if (!nameAr && !nameEn) continue;
  // Keep only education places: drop streets, stops, shops, mosques and other things that merely have "school" in the name.
  const edu = /^(school|kindergarten|childcare|college|university)$/;
  const nm = `${nameAr || ""} ${nameEn || ""}`;
  if (!edu.test(t.amenity || "") && !edu.test(t.building || "")) {
    if (t.highway || t.public_transport || t.railway || t.shop || t.place || t.landuse || t.leisure || t.tourism || t.office || t.craft || (t.amenity && !edu.test(t.amenity))) continue;
    if (/شارع|طريق|محور|موقف|محطة|كوبري|ميدان|street|road|\bst\b|station|driving|قيادة|سواق|مسجد|كنيسة|صيدلي|مطعم|كافيه|cafe|مكتبة|library|مستشفى|hospital|hostel|سكن|dorm/i.test(nm)) continue;
  }
  if (skip.test((nameEn || nameAr).trim())) continue;
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  const area = boxArea(areas, lat, lng);
  if (!area) continue;
  const c = classify(t);
  if (c.kind === "higher" && !/جامع[ةه]|university|معهد|institute|أكاديمي|اكاديمي|academy/i.test(nm)) continue; // faculties, halls and lettered buildings are parts of a university, not places to apply to
  const src = { name: "OpenStreetMap", url: `https://www.openstreetmap.org/${e.type}/${e.id}`, date: osmDate, license: "ODbL" };
  const addr = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ") || null;
  const rec = prep({
    id: `osm-${e.type[0]}${e.id}`, slug: `${slugify(nameEn || "") || "school"}-${e.type[0]}${e.id}`,
    nameAr, nameEn, kind: c.kind, type: c.type, typeAuto: !!c.type, stages: c.stages, gender: c.gender, curricula: [],
    area, lat: +lat.toFixed(5), lng: +lng.toFixed(5), address: addr,
    phones: (t.phone || t["contact:phone"] || "").split(/[;,]/).map((s) => s.trim()).filter(Boolean),
    email: t.email || t["contact:email"] || null, website: clean(t.website || t["contact:website"]),
    social: { facebook: t["contact:facebook"] || null }, grades: null, fees: [], admission: null, about: null, features: [],
    sources: [src], status: "auto", checked: osmDate, _typeFromName: !!c.type,
  });
  if (dropIds.has(rec.id)) { drop(rec, dropIds.get(rec.id)); continue; }
  const why = junkReason(rec); if (why) { drop(rec, why); continue; }
  // The same campus mapped twice (a node and a way, or two spellings).
  const hit = findMatch(rec);
  if (hit && hit.m.score > 40) { noteMerge(hit.s, rec, hit.m); fillFrom(hit.s, rec); prep(hit.s); continue; }
  out.push(rec);
}

// ── 2. Curated records ──────────────────────────────────────────────────────
// Matched to an existing record by osmId or by matchPair, otherwise added as new.
let merged = 0, added = 0;
for (const c of curated) {
  if (c.remove) { const i = out.findIndex((s) => s.id === c.osmId); if (i >= 0) out.splice(i, 1); continue; }
  const weakSrc = (c.sources || []).some((x) => x.name === "EasySchools");
  const newId = `cur-${slugify(c.slug || "") || slugify(c.nameEn || "")}`;
  if (dropIds.has(newId)) { drop(c, dropIds.get(newId)); continue; }
  { const why = !c.osmId && junkReason(c); if (why) { drop(c, why); continue; } }
  let base = c.osmId ? out.find((s) => s.id === c.osmId) : null, how = null;
  if (!base && !c.osmId) {
    const probe = prep({ nameAr: c.nameAr || null, nameEn: c.nameEn || null, kind: c.kind || "school", type: c.type || null, area: c.area, lat: c.lat ?? null, lng: c.lng ?? null, phones: c.phones || [], website: c.website || null, sources: c.sources || [], _loose: c.lat == null && !c.district, _typeFromName: c.typeAuto === true });
    const hit = findMatch(probe); if (hit) { base = hit.s; how = hit.m; noteMerge(base, probe, how); }
  }
  const isNew = !base;
  if (base) merged++; else { added++; base = { id: newId, slug: slugify(c.nameEn || "") || slugify(c.slug || "") || "place", lat: null, lng: null, phones: [], social: {}, kind: "school", type: null, status: "auto", stages: [], curricula: [], fees: [], features: [], sources: [], grades: null, feeRange: null, district: null, admission: null, about: null, email: null, website: null, address: null, gender: null, typeAuto: false, _loose: c.lat == null && !c.district }; out.push(base); }
  const { sources = [], social = {}, osmId, slug: _s, typeAuto: cAuto, rating: cRating, ...rest } = c;
  base.rating = betterRating(base.rating, cRating); // external aggregate rating: the one with more raters is kept
  const weak = weakSrc && !isNew;
  const before = { area: base.area, lat: base.lat, kind: base.kind, type: base.type, typeAuto: base.typeAuto, _fromName: base._typeFromName };
  for (const [k, v] of Object.entries(rest)) {
    if (empty(v)) continue;
    const cur = base[k];
    if (!isNew && ["phones", "stages", "curricula", "features"].includes(k)) { base[k] = weak ? union(cur, v) : union(v, cur); continue; } // keep what every source knows
    if (k === "feeRange" && cur && v && (cur.updated || "") > (v.updated || "")) continue; // the fresher range wins
    if (weak && !empty(cur) && k !== "feeRange" && k !== "district") continue;
    base[k] = v;
  }
  if (!isNew) {
    // Where is it? Coordinates beat text; a hand-curated area beats a listing's district default.
    if (before.lat != null) { base.area = before.area; } else if (c.lat != null) { base.area = c.area; base.lat = c.lat; base.lng = c.lng; } else if (weak) base.area = before.area;
    // What is it? A school entry wins over the nursery-listing entry of the same school.
    if (before.kind !== (c.kind || before.kind)) base.kind = [before.kind, c.kind].includes("school") ? "school" : before.kind;
    // Type: a stated type beats an inferred one; between two stated types the non-listing source wins.
    const incAuto = cAuto !== undefined ? !!cAuto : !!c.slug && !rest.grades && !rest.website;
    if (c.type) {
      if (!before.type) { base.type = c.type; base.typeAuto = incAuto; }
      else if (before.type === c.type) { base.type = c.type; base.typeAuto = before.typeAuto && incAuto; }
      else if (before.typeAuto && !incAuto) { base.type = c.type; base.typeAuto = false; }
      else if (!before.typeAuto && (incAuto || weak)) { base.type = before.type; base.typeAuto = false; }
      else { base.type = c.type; base.typeAuto = incAuto; }
    } else { base.type = before.type; base.typeAuto = before.typeAuto; }
    if (c.type && base.type === c.type && !(before.type === c.type && !before._fromName)) base._typeFromName = cAuto === true;
    base._names = union(base._names, [c.nameAr, c.nameEn].filter(Boolean));
  } else if (c.type) { base.typeAuto = cAuto !== undefined ? !!cAuto : !!c.slug && !rest.grades && !rest.website; base._typeFromName = cAuto === true; }
  { const so = Object.fromEntries(Object.entries(social).filter(([, v]) => v)); base.social = weak ? { ...so, ...Object.fromEntries(Object.entries(base.social).filter(([, v]) => v)) } : { ...base.social, ...so }; }
  if (isNew) { const g = classify({ name: base.nameAr || "", "name:en": base.nameEn || "" }); if (!base.type && g.type && base.kind === "school") { base.type = g.type; base.typeAuto = true; base._typeFromName = true; } if (!base.stages.length) base.stages = g.stages; if (!base.gender) base.gender = g.gender; }
  for (const x of sources) if (!base.sources.some((y) => y.url === x.url)) { if (weakSrc) base.sources.push(x); else base.sources.splice(sources.indexOf(x), 0, x); }
  base.checked = sources.map((s) => s.date).sort().pop() || base.checked;
  base._loose = !!base._loose && base.lat == null && !base.district;
  prep(base);
}

// ── 3. Field hygiene, junk, reclassification ────────────────────────────────
const final = [];
for (const s of out) {
  for (const k of ["nameAr", "nameEn", "address", "email", "website", "about", "gender", "district", "grades", "admission", "feeRange"]) if (s[k] === undefined || s[k] === "") s[k] = null;
  for (const k of ["nameAr", "nameEn", "address"]) if (typeof s[k] === "string") s[k] = s[k].replace(/[\u200B-\u200F\uFEFF]/g, "").replace(/\s+/g, " ").trim() || null;
  // An Arabic name sitting in the English slot is the same name twice (or belongs in the Arabic slot).
  if (s.nameEn && isArabic(s.nameEn)) { if (!s.nameAr) s.nameAr = s.nameEn; s.nameEn = null; Q.fields.arabicNameInEnglishSlot++; }
  if (dropIds.has(s.id)) { drop(s, dropIds.get(s.id)); continue; }
  const why = junkReason(s); if (why) { drop(s, why); continue; }
  // phones
  { const before = JSON.stringify(s.phones || []); const { phones, dropped, dupes } = normPhones(s.phones); Q.fields.phonesDropped += dropped; Q.fields.phonesDeduped += dupes; if (JSON.stringify(phones) !== before) Q.fields.phonesNormalised++; s.phones = phones; Q.fields.legacyPhones += phones.filter((p) => LEGACY_PHONE.test(p)).length; }
  // email
  if (s.email) { const e = cleanEmail(s.email); if (!e) Q.fields.emailsDropped++; else if (e !== s.email) Q.fields.emailsFixed++; s.email = e; }
  // links
  { const st = cleanLinks(s); Q.fields.websiteMovedToSocial += st.websiteMoved; Q.fields.websiteDropped += st.websiteDropped; Q.fields.socialDropped += st.socialDropped; Q.fields.socialMoved += st.socialMoved; Q.fields.socialCleaned += st.socialCleaned; Q.fields.admissionLinksDropped += st.admissionDropped; }
  // fees: EGP amounts outside a plausible yearly range are typos or another unit, so the line goes
  { const n = (s.fees || []).length; s.fees = (s.fees || []).filter(feeLineOk); Q.fields.feeLinesDropped += n - s.fees.length; }
  if (s.feeRange && !(feeOk(s.feeRange.min) && feeOk(s.feeRange.max) && s.feeRange.min <= s.feeRange.max && (s.feeRange.unit || "EGP") === "EGP")) { s.feeRange = null; Q.fields.feeRangesDropped++; }
  // kind
  const nm = `${s.nameAr || ""} ${s.nameEn || ""}`;
  const g = classify({ name: s.nameAr || "", "name:en": s.nameEn || "" });
  const setKind = (k, whyK) => { bump(Q.reclassified.kind, `${s.kind}→${k}`); if (Q.examples.reclassified.length < 80) Q.examples.reclassified.push(`kind ${s.kind}→${k}: ${label(s)} (${whyK})`); s.kind = k; };
  if (s.kind === "school" && /المعهد العال[يى]|معهد عال|معاهد عليا|higher? institute/i.test(nm)) setKind("higher", "name says higher institute");
  else if (s.kind === "higher" && /مدرس[ةه]|\bschool\b|ثانوي|اعدادي|إعدادي|ابتدائي|high ?school/i.test(nm) && !/جامع[ةه]|university|كلي[ةه] (ال)?(طب|هندس|صيدل|علوم|تجار|حقوق|آداب|تربي)|faculty|institute|معهد/i.test(nm)) setKind("school", "name says school");
  if (s.kind !== "school") { s.stages = s.kind === "nursery" ? [] : s.stages; if (s.type && s.typeAuto) { s.type = null; } if (!s.type) s.typeAuto = false; }
  // type
  if (s.kind === "school") {
    const setType = (t, whyT) => { s._typeFromName = true; bump(Q.reclassified.type, `${s.type || "null"}→${t}`); if (Q.examples.reclassified.length < 80) Q.examples.reclassified.push(`type ${s.type || "null"}→${t}: ${label(s)} (${whyT})`); s.type = t; s.typeAuto = true; };
    if (AZHAR_RE.test(nm) && s.type !== "azhar") { Q.reclassified.azharFromName++; setType("azhar", "name says Azhar"); }
    else if (!s.type && g.type) { Q.reclassified.typedFromName++; setType(g.type, "from the name"); }
    else if (!s.type && (s.curricula || []).some((c) => !["national", "azhar"].includes(c))) { Q.reclassified.typedFromCurricula++; setType("intl", "foreign curriculum listed"); }
    else if (s.type === "gov" && s.typeAuto && g.type && g.type !== "gov") setType(g.type, "from the name");
    if (!s.stages.length) s.stages = g.stages;
    if (!s.gender) s.gender = g.gender;
  }
  if (!s.type) s.typeAuto = false;
  s.typeAuto = !!s.typeAuto;
  s.rating = ratingOk(s.rating) ? s.rating : null;
  s.curated = !!(s.admission || s.fees.length || s.grades || s.feeRange);
  s.completeness = completeness(s);
  final.push(s);
}

// ── 4. Leftover duplicates (names learned late, two entries of one listing, and the weaker matches) ──
for (const s of final) prep(s);
const mergeAt = (i, j, m) => {
  const a = final[i], b = final[j];
  const [keep, gone] = b.completeness > a.completeness && a.id.startsWith("cur-") === b.id.startsWith("cur-") ? [b, a] : [a, b];
  noteMerge(keep, gone, m);
  if (keep.kind !== gone.kind) keep.kind = "school";
  fillFrom(keep, gone); keep.curated = !!(keep.admission || keep.fees.length || keep.grades || keep.feeRange); keep.phones = normPhones(keep.phones).phones; cleanLinks(keep); keep.completeness = completeness(keep); prep(keep);
  final[i] = keep; final.splice(j, 1);
};
for (let i = 0; i < final.length; i++) for (let j = final.length - 1; j > i; j--) { const m = matchPair(final[i], final[j], false); if (m && !m.weak && m.score > 40) mergeAt(i, j, m); }
// Weak matches: a record that could be two different places (e.g. a school's language section and its Azhar section) is left alone.
{
  const partners = new Map(); const add = (x, y) => (partners.get(x) || partners.set(x, new Set()).get(x)).add(y);
  for (let i = 0; i < final.length; i++) for (let j = i + 1; j < final.length; j++) { const m = matchPair(final[i], final[j], false); if (m && m.weak) { add(final[i], final[j]); add(final[j], final[i]); } }
  const ambiguous = new Set();
  for (const [x, ps] of partners) { const l = [...ps]; if (l.some((p, i) => l.slice(i + 1).some((q) => !matchPair(p, q, false)))) ambiguous.add(x); }
  Q.merged.leftAmbiguous = [...ambiguous].map((x) => `${label(x)} ↔ ${[...partners.get(x)].map(label).join(" | ")}`);
  for (let i = 0; i < final.length; i++) for (let j = final.length - 1; j > i; j--) {
    const a = final[i], b = final[j]; if (ambiguous.has(a) || ambiguous.has(b) || !partners.get(a)?.has(b)) continue;
    const m = matchPair(a, b, false); if (m && m.score > 40) mergeAt(i, j, m);
  }
}
// ── 5. Category fees: one official figure for a whole category (ministerial decree), applied to the records it covers ──
// Only records whose type a source stated (typeAuto false) and whose stage is known get the line; the school's own fees stay first.
Q.categoryFees = { rules: 0, records: 0, lines: 0, byType: {} };
if (fs.existsSync(root + "data/category-fees.json")) {
  const rules = rd("data/category-fees.json"); Q.categoryFees.rules = rules.length;
  for (const s of final) {
    if (s.kind !== "school" || !s.type || s.typeAuto) continue;
    const nm = `${s.nameAr || ""} ${s.nameEn || ""}`; let n = 0;
    for (const r of rules) {
      if (r.type && r.type !== s.type) continue;
      if (r.match && !new RegExp(r.match, "i").test(nm)) continue;
      if (r.excludeMatch && new RegExp(r.excludeMatch, "i").test(nm)) continue;
      if (r.stages && !r.stages.some((x) => s.stages.includes(x))) continue;
      if (s.fees.some((f) => f.sourceUrl === r.sourceUrl && f.grade === r.grade)) continue;
      s.fees.push({ grade: r.grade, amount: r.amount, year: r.year, note: [CATEGORY_FEE_NOTE, r.decree, r.detail].filter(Boolean).join(" — "), sourceUrl: r.sourceUrl });
      if (!s.sources.some((x) => x.url === r.sourceUrl)) s.sources.push({ name: r.sourceName, url: r.sourceUrl, date: r.date });
      n++;
    }
    if (n) { Q.categoryFees.records++; Q.categoryFees.lines += n; bump(Q.categoryFees.byType, s.type); s.curated = true; s.completeness = completeness(s); }
  }
}
for (const s of final) { delete s._names; delete s._keys; delete s._keysP; delete s._typeFromName; delete s._phones; delete s._site; delete s._loose; s.sources = s.sources.filter((x, i, l) => l.findIndex((y) => y.url === x.url) === i); }

// ── 6. Publish pass: placeholders out, phones dialable, types from Ministry names, bare records marked ──
Q.publish = publishPass(final, cityOf, { completeness });
console.log("publish:", Q.publish);

const seen = new Set();
for (const s of final) { let k = s.slug, i = 2; while (seen.has(k)) k = `${s.slug}-${i++}`; s.slug = k; seen.add(k); }
// Richest records first, so lists and the home page open on the places a parent can actually decide about.
final.sort((a, b) => b.completeness - a.completeness || (b.curated ? 1 : 0) - (a.curated ? 1 : 0) || (a.nameAr || a.nameEn).localeCompare(b.nameAr || b.nameEn, "ar"));
fs.mkdirSync(root + "data/generated", { recursive: true });
fs.writeFileSync(root + "data/generated/areas.json", JSON.stringify(areas));
fs.writeFileSync(root + "data/generated/schools.json", JSON.stringify(final));
if (!fs.existsSync(root + "data/generated/previews.json")) fs.writeFileSync(root + "data/generated/previews.json", "{}");

// ── stats + coverage ────────────────────────────────────────────────────────
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const cover = (list) => ({ records: list.length, avgCompleteness: list.length ? Math.round(list.reduce((t, s) => t + s.completeness, 0) / list.length) : 0, ...Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => { const app = list.filter((s) => f.kinds.includes(s.kind)); return [k, app.length ? pct(app.filter(f.has).length, app.length) : null]; })) });
const KINDS = ["school", "nursery", "higher"];
const coverage = {
  note: "Percent of records that have each field. A field counts only for the kinds it applies to (null = not applicable). phone = a number that can be dialled today (old 7-digit numbers do not count).",
  fields: Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => [k, { weight: f.w, kinds: f.kinds }])),
  overall: cover(final),
  perKind: Object.fromEntries(KINDS.map((k) => [k, cover(final.filter((s) => s.kind === k))])),
  perCity: Object.fromEntries(cities.map((c) => [c.slug, cover(final.filter((s) => cityOf[s.area] === c.slug))])),
  perArea: Object.fromEntries(areas.map((a) => [a.slug, cover(final.filter((s) => s.area === a.slug))])),
  perAreaKind: Object.fromEntries(areas.map((a) => [a.slug, Object.fromEntries(KINDS.map((k) => [k, cover(final.filter((s) => s.area === a.slug && s.kind === k))]))])),
};
const per = Object.fromEntries(areas.map((a) => [a.slug, final.filter((s) => s.area === a.slug).length]));
const perCity = Object.fromEntries(cities.map((c) => [c.slug, final.filter((s) => cityOf[s.area] === c.slug).length]));
const perKind = Object.fromEntries(KINDS.map((k) => [k, final.filter((s) => s.kind === k).length]));
const perType = {}; for (const s of final) if (s.kind === "school") bump(perType, s.type || "unknown");
const built = new Date().toISOString().slice(0, 10);
fs.writeFileSync(root + "data/generated/stats.json", JSON.stringify({ total: final.length, curated: final.filter((s) => s.curated).length, sourced: final.filter((s) => s.sources.length > 1 || !s.id.startsWith("osm")).length, perArea: per, perCity, perKind, perType, osmDate, built, coverage }));
if (fs.existsSync(root + "data/easyschools-import-stats.json")) Q.easyschoolsImport = rd("data/easyschools-import-stats.json");
Q.output = { total: final.length, perKind, perType, perCity, perArea: per, multiSource: final.filter((s) => new Set(srcOf(s)).size > 1).length };
fs.writeFileSync(root + "data/generated/quality.json", JSON.stringify(Q, null, 1));
console.log(`schools: ${final.length} (curated merged ${merged}, added ${added}; duplicates merged ${Q.merged.total}, dropped ${Q.dropped.total})`, perCity, gcAreas.length ? `${areas.length} areas` : per);
