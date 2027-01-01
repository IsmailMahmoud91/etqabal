// Fails the build when a record breaks the data rules (CI gate).
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const schools = JSON.parse(fs.readFileSync(root + "data/generated/schools.json", "utf8"));
const areas = new Set(JSON.parse(fs.readFileSync(root + "data/areas.json", "utf8")).map((a) => a.slug));
const TYPES = new Set(["gov", "exp", "private", "lang", "intl", "azhar", null]);
const KINDS = new Set(["school", "nursery", "higher"]);
const errs = [], slugs = new Set();
for (const s of schools) {
  const e = (m) => errs.push(`${s.slug}: ${m}`);
  if (!s.nameAr && !s.nameEn) e("no name");
  if (slugs.has(s.slug)) e("duplicate slug"); slugs.add(s.slug);
  if (!/^[a-z0-9-]+$/.test(s.slug)) e("bad slug");
  if (!areas.has(s.area)) e(`unknown area ${s.area}`);
  if (!KINDS.has(s.kind)) e(`bad kind ${s.kind}`);
  if (!TYPES.has(s.type ?? null)) e(`bad type ${s.type}`);
  if (!s.sources?.length) e("no source: every record needs at least one source");
  for (const x of s.sources || []) if (!/^https?:\/\//.test(x.url) || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) e("source needs url and date");
  for (const f of s.fees || []) if (!(f.amount > 0) || !f.grade || !f.year || !/^https?:\/\//.test(f.sourceUrl || "")) e("fee needs amount, grade, year and sourceUrl");
  if (s.lat != null && (s.lat < 29.5 || s.lat > 30.5 || s.lng < 31 || s.lng > 32.1)) e("coordinates outside Greater Cairo");
  for (const u of [s.website, ...Object.values(s.social || {})]) if (u && !/^https?:\/\//.test(u)) e(`bad url ${u}`);
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log(`data ok: ${schools.length} records`);
