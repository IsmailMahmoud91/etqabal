// Turns the raw EasySchools listing extract (facts only: names, district, type, levels, certificates, fee range)
// into curated records. No descriptions, ratings, reviews or images are taken.
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const raw = JSON.parse(fs.readFileSync(root + "data/raw/easyschools-cairo.json", "utf8"));
const DATE = raw.fetched, rows = raw.rows;
const areas = JSON.parse(fs.readFileSync(root + "data/areas.json", "utf8"));
const boxArea = (lat, lng) => areas.find((a) => a.boxes.some(([s, w, n, e]) => lat >= s && lat <= n && lng >= w && lng <= e))?.slug || null;
const profPath = root + "data/raw/easyschools-profiles.json";
const prof = new Map((fs.existsSync(profPath) ? JSON.parse(fs.readFileSync(profPath, "utf8")).rows : []).map((p) => [p.id, p]));
const url = (u) => (u && /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u.trim()) ? u.trim() : u && /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(u.trim()) ? "https://" + u.trim() : null);
const D = [[/الرحاب/, "rehab"], [/مدينت[ىي]/, "madinaty"], [/الشروق/, "shorouk"], [/مدينة نصر/, "nasr-city"], [/مصر الجديدة/, "heliopolis"], [/النزهة|شيراتون/, "nozha-sheraton"], [/المعادي/, "maadi"], [/المقطم/, "mokattam"], [/القطامية/, "katameya"], [/بدر|العاصمة|المستقبل/, "new-capital-badr"], [/الزيتون|حدائق القبة/, "zeitoun-kobba"], [/عين شمس|المطرية/, "ain-shams-matareya"], [/شبرا|روض الفرج|الساحل/, "shubra"], [/حلوان|15 مايو/, "helwan-15may"]];
const areaOf = (r) => {
  const d = (r.dar || "").trim(), n = `${r.ar || ""} ${r.en || ""}`;
  if (/القاهرة الجديدة|التجمع/.test(d)) return /الرحاب|rehab/i.test(n) ? "rehab" : /القطامية|katam|kattam/i.test(n) ? "katameya" : /التجمع الأول|التجمع الاول|التجمع الثالث|first settlement|1st settlement/i.test(n) ? "first-third-settlement" : "fifth-settlement";
  return D.find(([re]) => re.test(d))?.[1] || null;
};
const has = (a, re) => (a || []).some((x) => re.test(x));
const out = [];
for (const r of rows) {
  const p = prof.get(r.id) || {};
  const lat = +p.lat, lng = +p.lng, geo = lat > 29.5 && lat < 30.5 && lng > 31 && lng < 32.1;
  const area = (geo && boxArea(lat, lng)) || areaOf(r); if (!area || (!r.ar && !r.en)) continue;
  const page = `https://www.easyschools.org/ar/schoolProfile/${encodeURI(r.slug || "")}`;
  const type = has(r.ty, /زهر/) ? "azhar" : has(r.ty, /دولي/) ? "intl" : has(r.ty, /تجريب|رسمي/) ? "exp" : has(r.ty, /حكوم/) ? "gov" : has(r.ty, /لغات/) ? "lang" : has(r.ty, /خاص/) ? "private" : null;
  const stages = [["primary", /ابتدائ/], ["prep", /اعداد|إعداد/], ["secondary", /ثانو/]].filter(([, re]) => has(r.lv, re)).map(([k]) => k);
  const onlyNursery = r.lv.length > 0 && r.lv.every((x) => /حضانة|تمهيد/.test(x));
  const curricula = [["national", /المصري/], ["ig", /بريطاني/], ["american", /امريك|أمريك/], ["french", /فرنس/], ["german", /لمان/], ["canadian", /كندي/], ["azhar", /زهر/], ["ib", /IB|بكالوريا/i]].filter(([, re]) => has(r.cert, re)).map(([k]) => k);
  const gender = has(r.gen, /^مختلط$/) ? "mixed" : has(r.gen, /^بنات$/) && !has(r.gen, /^ولاد$/) ? "girls" : has(r.gen, /^ولاد$/) && !has(r.gen, /^بنات$/) ? "boys" : null;
  const feeOk = r.fmin > 0 && r.fmax >= r.fmin && (r.unit || "EGP") === "EGP";
  const rec = {
    slug: `es-${r.id}-${r.slug || ""}`, area, kind: onlyNursery ? "nursery" : "school", nameAr: (r.ar || "").trim() || null, nameEn: (r.en || "").trim() || null,
    type, stages, curricula, gender, district: (r.dar || "").trim(), features: (r.oth || []).slice(0, 10),
    feeRange: feeOk ? { min: r.fmin, max: r.fmax, unit: "EGP", source: "EasySchools", updated: r.upd || "" } : null,
    lat: geo ? +lat.toFixed(5) : null, lng: geo ? +lng.toFixed(5) : null, address: p.addrAr || p.addr || null,
    phones: (p.phone || "").split(/[\/,;،]|\s-\s/).map((x) => x.trim()).filter((x) => /\d{4,}/.test(x) && x.length < 22).slice(0, 4),
    email: p.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) ? p.email : null, website: url(p.web),
    social: { facebook: url(p.fb), instagram: url(p.ig), youtube: url(p.yt), linkedin: url(p.li) },
    admission: url(p.admUrl) ? { url: url(p.admUrl) } : null,
    fees: (p.fees || []).filter((f) => f[1] > 0 && (f[2] || "EGP") === "EGP" && f[0]).slice(0, 40).map((f) => ({ grade: f[0], amount: f[1], year: "السنة غير مذكورة", sourceUrl: page })),
    grades: has(r.lv, /حضانة|تمهيد/) && stages.length ? { from: "رياض أطفال", to: stages.includes("secondary") ? "ثانوي" : stages.includes("prep") ? "إعدادي" : "ابتدائي" } : null,
    sources: [{ name: "EasySchools", url: page, date: DATE }],
  };
  out.push(rec);
}
// Nurseries come from their own listing, which already carries contact details and coordinates.
const nurPath = root + "data/raw/easyschools-nurseries.json";
let nur = 0;
if (fs.existsSync(nurPath)) {
  const nraw = JSON.parse(fs.readFileSync(nurPath, "utf8"));
  for (const r of nraw.rows) {
    const name = (r.name || "").trim(); if (name.length < 3 || /test|تجربة/i.test(name) || /^[\d\s\p{P}]+$/u.test(name)) continue;
    const lat = +r.lat, lng = +r.lng, geo = lat > 29.5 && lat < 30.5 && lng > 31 && lng < 32.1;
    const area = (geo && boxArea(lat, lng)) || areaOf({ dar: r.dar, ar: name, en: r.en }); if (!area) continue;
    const page = `https://www.easyschools.org/ar/nursery-profile/${encodeURI(r.slug || "")}`;
    const feeOk = r.fmin > 0 && r.fmax >= r.fmin && (r.unit || "EGP") === "EGP";
    const isAr = /[\u0621-\u064A]/.test(name);
    out.push({ slug: `esn-${r.id}-${r.slug || ""}`, area, kind: "nursery", nameAr: isAr ? name : null, nameEn: isAr ? (r.en && !/[\u0621-\u064A]/.test(r.en) ? r.en : null) : name, district: (r.dar || "").trim(),
      lat: geo ? +lat.toFixed(5) : null, lng: geo ? +lng.toFixed(5) : null, address: r.addr && r.addr.length > 5 ? r.addr : null,
      phones: (r.phone || "").split(/[\/,;،]|\s-\s/).map((x) => x.trim()).filter((x) => /\d{4,}/.test(x) && x.length < 22).slice(0, 4),
      email: r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) && !/mailinator/.test(r.email) ? r.email : null, website: url(r.web),
      social: { facebook: url(r.fb), instagram: url(r.ig), youtube: url(r.yt), linkedin: url(r.li) }, admission: url(r.admUrl) ? { url: url(r.admUrl) } : null, features: (r.oth || []).slice(0, 10),
      feeRange: feeOk ? { min: r.fmin, max: r.fmax, unit: "EGP", source: "EasySchools", updated: r.upd || "" } : null,
      sources: [{ name: "EasySchools", url: page, date: nraw.fetched }] });
    nur++;
  }
}
fs.writeFileSync(root + "data/curated/zz-easyschools.json", JSON.stringify(out));
console.log(`easyschools: ${rows.length} school rows, ${nur} nurseries -> ${out.length} records in our areas`);
