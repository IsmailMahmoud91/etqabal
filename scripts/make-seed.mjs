// Writes supabase/seed.sql from the generated JSON so the database starts with the same data as the site.
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const schools = JSON.parse(fs.readFileSync(root + "data/generated/schools.json", "utf8"));
const areas = JSON.parse(fs.readFileSync(root + "data/generated/areas.json", "utf8")); // Cairo + the generated Greater Cairo districts
const cities = JSON.parse(fs.readFileSync(root + "data/cities.json", "utf8")), CITY_EN = { cairo: "Cairo", giza: "Giza", qalyubia: "Qalyubia" };
const q = (v) => (v == null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${(a || []).map(q).join(",")}]::text[]`;
let sql = "insert into countries values ('EG','مصر','Egypt') on conflict do nothing;\n";
for (const c of cities) sql += `insert into cities (country_code, slug, name_ar, name_en) values ('EG',${q(c.slug)},${q(c.nameAr)},${q(CITY_EN[c.slug] || c.slug)}) on conflict do nothing;\n`;
for (const a of areas) sql += `insert into areas (city_id, slug, name_ar, name_en, wave) select id, ${q(a.slug)}, ${q(a.nameAr)}, ${q(a.nameEn)}, ${a.wave} from cities where slug=${q(a.city)} on conflict (slug) do nothing;\n`;
let ratings = 0; // external_ratings needs migration 0002_ratings.sql
for (const s of schools) {
  sql += `insert into schools (external_id, slug, name_ar, name_en, kind, type, type_auto, gender, curricula, stages, grade_from, grade_to, area_id, address, location, phones, email, website, social_links, about, features, admission_url, admission_note, status, checked_at) select ${q(s.id)}, ${q(s.slug)}, ${q(s.nameAr)}, ${q(s.nameEn)}, ${q(s.kind)}, ${q(s.type)}, ${!!s.typeAuto}, ${q(s.gender)}, ${arr(s.curricula)}, ${arr(s.stages)}, ${q(s.grades?.from)}, ${q(s.grades?.to)}, id, ${q(s.address)}, ${s.lat == null ? "null" : `st_point(${s.lng}, ${s.lat})::geography`}, ${arr(s.phones)}, ${q(s.email)}, ${q(s.website)}, ${q(JSON.stringify(s.social || {}))}::jsonb, ${q(s.about)}, ${arr(s.features)}, ${q(s.admission?.url)}, ${q(s.admission?.note)}, ${q(s.status)}, ${q(s.checked)} from areas where slug=${q(s.area)} on conflict (external_id) do nothing;\n`;
  for (const x of s.sources) sql += `insert into sources (school_id, name, url, license, checked_at) select id, ${q(x.name)}, ${q(x.url)}, ${q(x.license)}, ${q(x.date)} from schools where external_id=${q(s.id)};\n`;
  if (s.rating) { ratings++; sql += `insert into external_ratings (school_id, source, value, count, url, checked_at) select id, ${q(s.rating.source)}, ${s.rating.value}, ${s.rating.count}, ${q(s.rating.url)}, ${q(s.rating.date)} from schools where external_id=${q(s.id)} on conflict (school_id, source) do update set value = excluded.value, count = excluded.count, url = excluded.url, checked_at = excluded.checked_at;\n`; }
  for (const f of s.fees || []) sql += `insert into fees (school_id, grade, amount, currency, school_year, note, source_url, checked_at) select id, ${q(f.grade)}, ${f.amount}, ${q(f.currency || "EGP")}, ${q(f.year)}, ${q(f.note)}, ${q(f.sourceUrl)}, ${q(s.checked)} from schools where external_id=${q(s.id)};\n`;
}
fs.writeFileSync(root + "supabase/seed.sql", sql);
console.log(`seed.sql: ${schools.length} schools, ${ratings} external ratings`);
