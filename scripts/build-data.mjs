// Builds data/generated/schools.json from the raw OpenStreetMap extract plus hand-curated records.
// Rule: nothing is invented. A field with no source stays empty and shows on the site as "needs update".
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const rd = (p) => JSON.parse(fs.readFileSync(root + p, "utf8"));
const areas = rd("data/areas.json");
const osm = rd("data/raw/osm-cairo.json");
const osmDate = (osm.osm3s?.timestamp_osm_base || "").slice(0, 10);
const curatedDir = root + "data/curated/";
const curated = fs.readdirSync(curatedDir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => JSON.parse(fs.readFileSync(curatedDir + f, "utf8")));

const areaOf = (lat, lng) => areas.find((a) => a.boxes.some(([s, w, n, e]) => lat >= s && lat <= n && lng >= w && lng <= e))?.slug || null;
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const norm = (s) => (s || "").toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\b(school|schools|the|مدرسه|مدارس)\b/g, "").replace(/[^a-z0-9\u0621-\u064A]+/g, " ").trim();
const has = (s, re) => re.test(s);

function classify(t) {
  const n = `${t.name || ""} ${t["name:ar"] || ""} ${t["name:en"] || ""}`;
  const a = t.amenity;
  const b = t.building;
  let kind = a === "kindergarten" || a === "childcare" || b === "kindergarten" || has(n, /حضان|nursery|preschool|pre-school|kindergarten|روضة|day ?care/i) ? "nursery" : a === "university" || a === "college" || b === "university" || b === "college" || (!a && has(n, /جامع[ةه]|معهد عال|المعهد العالي|university|higher institute/i)) ? "higher" : "school";
  let type = null;
  if (kind === "school") {
    if (has(n, /أزهر|ازهر|azhar|معهد .*(ابتدائي|إعدادي|اعدادي|ثانوي)/i)) type = "azhar";
    else if (has(n, /international|الدولي|دولية|american|british|canadian|german|deutsche|french|française|IGCSE/i)) type = "intl";
    else if (has(n, /الرسمية|رسمية للغات|تجريبي|experimental|governmental language/i)) type = "exp";
    else if (has(n, /لغات|language/i)) type = "lang";
    else if (has(n, /الخاصة|خاصة|private/i)) type = "private";
    else if (has(n, /الابتدائي|الإعدادي|الاعدادي|الثانوي|ابتدائي|إعدادي|اعدادي|ثانوي|primary|preparatory|secondary/i)) type = "gov";
  }
  const stages = [];
  if (kind === "school") {
    if (has(n, /ابتدائي|primary|elementary/i)) stages.push("primary");
    if (has(n, /إعدادي|اعدادي|preparatory|middle/i)) stages.push("prep");
    if (has(n, /ثانوي|secondary|high school/i)) stages.push("secondary");
  }
  const gender = has(n, /بنات|girls/i) && !has(n, /بنين|boys/i) ? "girls" : has(n, /بنين|boys/i) && !has(n, /بنات|girls/i) ? "boys" : null;
  return { kind, type, stages, gender };
}
const clean = (u) => (u ? (/^https?:\/\//.test(u) ? u : "https://" + u) : null);
const skip = /^(u\.? ?c\.? ?mas|uc ?math|يو سى ماس|miss english|nursery|school|مدرسة|حضانة)$/i;

const out = [];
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
  const area = areaOf(lat, lng);
  if (!area) continue;
  const c = classify(t);
  if (c.kind === "higher" && !/جامع[ةه]|university|معهد|institute|أكاديمي|academy/i.test(nm)) continue; // faculties, halls and lettered buildings are parts of a university, not places to apply to
  if ((nameAr || nameEn).trim().length < 4) continue;
  const src = { name: "OpenStreetMap", url: `https://www.openstreetmap.org/${e.type}/${e.id}`, date: osmDate, license: "ODbL" };
  const addr = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ") || null;
  out.push({
    id: `osm-${e.type[0]}${e.id}`, slug: `${slugify(nameEn || "") || "school"}-${e.type[0]}${e.id}`,
    nameAr, nameEn, kind: c.kind, type: c.type, typeAuto: !!c.type, stages: c.stages, gender: c.gender, curricula: [],
    area, lat: +lat.toFixed(5), lng: +lng.toFixed(5), address: addr,
    phones: (t.phone || t["contact:phone"] || "").split(/[;,]/).map((s) => s.trim()).filter(Boolean),
    email: t.email || t["contact:email"] || null, website: clean(t.website || t["contact:website"]),
    social: { facebook: clean(t["contact:facebook"]) }, grades: null, fees: [], admission: null, about: null, features: [],
    sources: [src], status: "auto", checked: osmDate,
  });
}
// Drop OSM duplicates: same normalised name within ~700 m (a campus mapped twice).
for (let i = out.length - 1; i >= 0; i--) {
  const a = out[i];
  const j = out.findIndex((b, k) => k < i && b.kind === a.kind && norm(b.nameEn || b.nameAr) === norm(a.nameEn || a.nameAr) && Math.hypot(a.lat - b.lat, a.lng - b.lng) < 0.007);
  if (j >= 0) { const b = out[j]; for (const k of ["nameAr", "nameEn", "website", "email", "address"]) b[k] ||= a[k]; if (!b.phones.length) b.phones = a.phones; out.splice(i, 1); }
}
// Curated records: matched to an OSM record by osmId or by normalised name inside the same area, otherwise added as new.
let merged = 0, added = 0;
for (const c of curated) {
  if (c.remove) { const i = out.findIndex((s) => s.id === c.osmId); if (i >= 0) out.splice(i, 1); continue; }
  let base = out.find((s) => (c.osmId && s.id === c.osmId) || (s.area === c.area && [s.nameAr, s.nameEn].some((n) => n && [c.nameAr, c.nameEn].some((m) => m && norm(n) === norm(m)))));
  const isNew = !base;
  if (base) merged++; else { added++; base = { id: `cur-${slugify(c.slug || "") || slugify(c.nameEn || "")}`, slug: slugify(c.nameEn || "") || slugify(c.slug || "") || "place", lat: null, lng: null, phones: [], social: {}, kind: "school", type: null, status: "auto", stages: [], curricula: [], fees: [], features: [], sources: [], grades: null, feeRange: null, district: null, admission: null, about: null, email: null, website: null, address: null, gender: null, typeAuto: false }; out.push(base); }
  const { sources = [], social = {}, osmId, slug: _s, ...rest } = c;
  const weakSrc = (c.sources || []).some((x) => x.name === "EasySchools"); const weak = weakSrc && !isNew;
  for (const [k, v] of Object.entries(rest)) if (v !== null && v !== undefined && !(Array.isArray(v) && !v.length)) { const cur = base[k]; if (weak && cur !== null && cur !== undefined && !(Array.isArray(cur) && !cur.length) && k !== "feeRange" && k !== "district") continue; base[k] = v; }
  if (rest.type && !weak) base.typeAuto = !!c.slug && !rest.grades && !rest.website; else if (rest.type && base.type === rest.type) base.typeAuto = false;
  { const so = Object.fromEntries(Object.entries(social).filter(([, v]) => v)); base.social = weak ? { ...so, ...Object.fromEntries(Object.entries(base.social).filter(([, v]) => v)) } : { ...base.social, ...so }; }
  if (isNew) { const g = classify({ name: base.nameAr || "", "name:en": base.nameEn || "" }); if (!base.type && g.type && base.kind === "school") { base.type = g.type; base.typeAuto = true; } if (!base.stages.length) base.stages = g.stages; if (!base.gender) base.gender = g.gender; }
  base.sources = weakSrc ? [...base.sources, ...sources] : [...sources, ...base.sources];
  base.curated = !!(base.admission || base.fees.length || base.grades || base.feeRange);
  base.checked = sources.map((s) => s.date).sort().pop() || base.checked;
}
const seen = new Set();
for (const s of out) { let k = s.slug, i = 2; while (seen.has(k)) k = `${s.slug}-${i++}`; s.slug = k; seen.add(k); }
out.sort((a, b) => (b.curated ? 1 : 0) - (a.curated ? 1 : 0) || (a.nameAr || a.nameEn).localeCompare(b.nameAr || b.nameEn, "ar"));
fs.mkdirSync(root + "data/generated", { recursive: true });
fs.writeFileSync(root + "data/generated/schools.json", JSON.stringify(out));
if (!fs.existsSync(root + "data/generated/previews.json")) fs.writeFileSync(root + "data/generated/previews.json", "{}");
const per = Object.fromEntries(areas.map((a) => [a.slug, out.filter((s) => s.area === a.slug).length]));
fs.writeFileSync(root + "data/generated/stats.json", JSON.stringify({ total: out.length, curated: out.filter((s) => s.curated).length, sourced: out.filter((s) => s.sources.length > 1 || !s.id.startsWith('osm')).length, perArea: per, osmDate, built: new Date().toISOString().slice(0, 10) }));
console.log(`schools: ${out.length} (curated merged ${merged}, added ${added})`, per);
