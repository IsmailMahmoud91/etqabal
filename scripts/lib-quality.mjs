// Shared data-quality helpers for import-easyschools.mjs, build-data.mjs and validate-data.mjs.
// Rule of the product: nothing is invented. Everything here only cleans, normalises, matches or drops what a source already gave.

// ───────────────────────── text folding ─────────────────────────
const AR = /[\u0621-\u064A]/;
export const isArabic = (s) => AR.test(s || "");
export const fold = (s) => (s || "").toLowerCase().replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/[ىی]/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "")
  .normalize("NFKD").replace(/[\u0300-\u036f\u200B-\u200F\u202A-\u202E\uFEFF\u064B-\u0655\u0640\u0670]/g, "")
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^a-z0-9\u0621-\u064A]+/g, " ").trim();
// Folded full name with only the words "school/مدرسة" removed: two records with the same value here carry the same name.
export const plainName = (s) => fold(s).split(" ").filter((t) => t && !/^(school|schools|the|مدرسه|مدارس)$/.test(t)).join(" ");

// ───────────────────────── geography ─────────────────────────
export const km = (a, b) => (a && b && a.lat != null && b.lat != null ? Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 96) : null);
export const inCairo = (lat, lng) => lat > 29.5 && lat < 30.5 && lng > 31 && lng < 32.1;
// Greater Cairo sanity bounds: Cairo, Giza with 6th of October and Sheikh Zayed, Qalyubia up to Banha. Coordinates outside are dropped.
export const GC_BOUNDS = { s: 29.6, n: 30.6, w: 30.75, e: 32.1 };
export const inGreaterCairo = (lat, lng) => lat >= GC_BOUNDS.s && lat <= GC_BOUNDS.n && lng >= GC_BOUNDS.w && lng <= GC_BOUNDS.e;
// The "other districts" area of a city collects places from districts far apart, so inside it "same area" also needs the same district.
export const FOLDED_AREA = /^other-/;
export const sameLocality = (a, b) => a.area === b.area && (!FOLDED_AREA.test(a.area || "") || fold(a.district || "") === fold(b.district || ""));
export const boxDist = (lat, lng, [s, w, n, e]) => Math.hypot(Math.max(s - lat, 0, lat - n) * 111, Math.max(w - lng, 0, lng - e) * 96);
export const areaDist = (areas, slug, lat, lng) => Math.min(...(areas.find((a) => a.slug === slug)?.boxes || []).map((b) => boxDist(lat, lng, b)), Infinity);
export const boxArea = (areas, lat, lng) => areas.find((a) => a.boxes.some((b) => boxDist(lat, lng, b) === 0))?.slug || null;

// Words in an address or a name that say which of our areas a place is in. Order = priority when several match.
// "Katameya ring road" is a road that crosses several areas, so it does not count as a hint for Katameya.
const HINTS = [
  ["rehab", /الرحاب|\bal[- ]?rehab|\bel[- ]?rehab|rehab city/i],
  ["madinaty", /مدينت[يى]|madinaty|madinty/i],
  ["shorouk", /(?<!شارع |ش |ش\. |مدرس[ةه] |مدارس )الشروق|sho?rou?[kq] city|sherou[kq] city|shorou[kq] city|el[- ]?sho?rou[kq]|el[- ]?sherou[kq]|al[- ]?sho?rou[kq]/i],
  ["first-third-settlement", /التجمع ال[أا]ول|التجمع الثالث|(first|1st|third|3rd)\s+(settlement|compound)|tagam+o[a']* (al )?(awal|awl|thaleth)/i],
  ["new-capital-badr", /العاصم[ةه] ال[إا]داري[ةه]|new (administrative )?capital|مدين[ةه] بدر|badr city|المستقبل سيتي|mostakbal city|mostaqbal city/i],
  ["katameya", /(?<!طريق )القطامي[ةه](?! الدائري)|\b[kq]att?am[ei]ya(?!\s+(ring|rd|road|-))/i],
  ["fifth-settlement", /التجمع الخامس|(fifth|5th)\s+(settlement|compound)|التسعين|\b90th?\b|ninet(y|ieth) (st|street)/i],
  ["nasr-city", /مدين[ةه] نصر|nasr city/i],
  ["nozha-sheraton", /(?<!ش |ش\. |شارع )النزه[ةه]|\bnozha(?!\s+(st\b|street))|شيراتون|sheraton/i],
  ["heliopolis", /مصر الجديد[ةه]|(?<!new )heliopolis|هليوبوليس(?! الجديد)/i],
  ["maadi", /المعاد[يى]|\bmaa?di\b|ma'adi/i],
  ["mokattam", /المقطم|mo[kq]att?am/i],
  ["zeitoun-kobba", /الزيتون|z[ae]?[iy]?t+ou?n\b|حدا[ئي]ق القب[ةه]|hada[iy]e[kq] el [kq]o?bb?a|حمامات القب[ةه]|hamm?amm?at el [kq]o?bb?a/i],
  ["ain-shams-matareya", /عين شمس|ain shams|المطري[ةه]|matar[ei]ya/i],
  ["shubra", /شبرا|sho?ubra|روض الفرج|ro[ao]?d el farag/i],
  ["helwan-15may", /حلوان(?!ي)|helwan(?!i)|15 مايو|15th? (of )?may/i],
];
// Street names are removed first: "شارع عين شمس" or "El Nozha St." name a street, not the area the place is in.
const noStreets = (t) => (t || "").replace(/(شارع|ش\.?)\s+\S+(\s+(?![-–،,])\S+)?/g, " ").replace(/[\w'’.]+([\s-]+[\w'’.]+)?\s+(st|str|street|rd|road)\b\.?/gi, " ");
export const areaHints = (text) => { const t = noStreets(text); return HINTS.filter(([, re]) => re.test(t)).map(([slug]) => slug); };
// Localities outside the 16 covered areas; used only to confirm that far-off coordinates really are somewhere else.
// Areas whose approximate boxes touch: coordinates in one are not a contradiction of a district that means the other.
const ADJ = "fifth-settlement:first-third-settlement fifth-settlement:rehab fifth-settlement:katameya fifth-settlement:new-capital-badr first-third-settlement:rehab first-third-settlement:nasr-city first-third-settlement:nozha-sheraton madinaty:shorouk madinaty:new-capital-badr shorouk:new-capital-badr nasr-city:heliopolis nasr-city:nozha-sheraton nasr-city:mokattam heliopolis:nozha-sheraton heliopolis:zeitoun-kobba heliopolis:ain-shams-matareya nozha-sheraton:ain-shams-matareya zeitoun-kobba:ain-shams-matareya zeitoun-kobba:shubra maadi:mokattam maadi:katameya mokattam:katameya".split(" ");
export const adjacent = (a, b) => ADJ.includes(`${a}:${b}`) || ADJ.includes(`${b}:${a}`);
export const OUTSIDE_RE = /العبور|\bobour\b|6th? (of )?october|السادس من [أا]كتوبر|6 [أا]كتوبر|sheikh zayed|الشيخ زايد|\bgiza\b|الجيز[ةه]|\bharam\b|الهرم|alex(andria)? desert|الصحراوي/i;

// ───────────────────────── phones ─────────────────────────
// Canonical forms: mobile 01XXXXXXXXX, Cairo landline 02XXXXXXXX, hotline 1XXXX, foreign +XXXXXXXX.
// Numbers in a format Egypt retired (7-digit Cairo lines, 02 + 7 digits, 10-digit mobiles from before 2011) cannot be dialled as written.
// They are kept exactly as the source wrote them (nothing is guessed) and are marked by LEGACY_PHONE so they never count as a usable phone.
export const LEGACY_PHONE = /^([2-9]\d{6}|02\d{7}|01\d{8})$/;
export const PHONE_RE = /^(01[0125]\d{8}|02[23]\d{7}|0[3-9]\d{8}|1\d{4}|\+[1-9]\d{7,14}|[2-9]\d{6}|02\d{7}|01\d{8})$/;
const fakeDigits = (d) => /(\d)\1{6,}/.test(d) || /0123456|1234567|2345678|7654321/.test(d) || /^0?1[0125]0{8}$/.test(d);
export function normPhone(raw) {
  const s = String(raw || "").replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  let d = s.replace(/\D/g, "");
  if (!d) return null;
  const intl = /^\s*\(?\s*\+/.test(s) || d.startsWith("00");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^0201[0125]\d{8}$/.test(d)) d = d.slice(2); // "020 10…": the country code written with one zero
  if (d.startsWith("20") && (d.length >= 11 || intl)) { // country code 20, with or without the trunk zero after it
    const rest = d.slice(2).replace(/^0/, "");
    if (/^1[0125]\d{8}$/.test(rest) || /^2[23]\d{7}$/.test(rest)) d = "0" + rest; else if (/^[23]\d{7}$/.test(rest)) d = "02" + rest; else if (intl) return null;
  } else if (intl && /^2(0?1[0125]\d{8}|0?2[23]\d{7}|1\d{4})$/.test(d)) d = d.slice(1).replace(/^(?=[12]\d{8,9}$)/, "0"); // "+2 010…", "(+2) 16xxx"
  else if (intl && !d.startsWith("0")) return d.length >= 8 && d.length <= 15 && !d.startsWith("2") && !fakeDigits(d) ? "+" + d : null; // a leading 0 after "+" is a local number with a stray plus
  if (fakeDigits(d)) return null;
  if (/^01[0125]\d{8}$/.test(d)) return d;
  if (/^1[0125]\d{8}$/.test(d)) return "0" + d;
  if (/^02[23]\d{7}$/.test(d)) return d;
  if (/^2[23]\d{7}$/.test(d)) return "0" + d;
  if (/^[23]\d{7}$/.test(d)) return "02" + d; // every covered area is inside Cairo's 02 code
  if (/^0[3-9]\d{8}$/.test(d)) return d; // another governorate's landline, as written
  if (/^1\d{4}$/.test(d)) return d;
  if (LEGACY_PHONE.test(d)) return d;
  return null;
}
// Splits a free-text phone field into numbers. Understands lists ("a / b - c"), ranges ("25375301-10") and numbers typed in groups.
export function normPhones(list) {
  const out = []; let dropped = 0, dupes = 0;
  const push = (n) => { if (out.includes(n)) dupes++; else out.push(n); };
  for (const raw of list || []) {
    let txt = String(raw).replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\((?=[^)]*[a-z\u0621-\u064A])[^)]*\)/gi, " ");
    for (let i = 0; i < 4; i++) txt = txt.replace(/(\d{7,})\s*[-–\/]\s*\d{1,3}(?![\d ]*\d{4})(?!\d)/g, "$1 ; "); // "…301-10", "…833-34-35", "…301/2/3"
    const pieces = txt.split(/[\/,;،|_]|\s+[-–—]+\s*|\s{2,}|\s+و|(?<=\d{5})\s*[-–—]+\s*(?=\d{5})|(?<=\d)\s*(?=\(?\+)/);
    for (const p of pieces) {
      if (!/\d{4,}/.test(p.replace(/\D/g, ""))) continue;
      const n = normPhone(p); if (n) { push(n); continue; }
      // several numbers typed in groups with single spaces: join groups until they form a number
      const groups = p.match(/\+?\d+/g) || []; let acc = "", got = 0;
      for (const g of groups) { acc += g; const m = acc.replace(/\D/g, "").length >= 8 || /^1\d{4}$/.test(acc) ? normPhone(acc) : null; if (m && !LEGACY_PHONE.test(m)) { push(m); got++; acc = ""; } else if (acc.replace(/\D/g, "").length > 13) acc = ""; }
      if (!got || acc) dropped++;
    }
  }
  return { phones: out.slice(0, 4), dropped, dupes };
}

// ───────────────────────── urls, social, email ─────────────────────────
export function cleanUrl(u) {
  if (!u || typeof u !== "string") return null;
  let s = u.trim().replace(/[\u200B-\u200F\uFEFF]/g, ""); if (!s || /\s/.test(s)) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  try { const x = new URL(s); if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(x.hostname)) return null; return x.href; } catch { return null; }
}
const host = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^(www|m|web|mobile|[a-z]{2}-[a-z]{2}|[a-z]{2})\.(?=(facebook|instagram|youtube|linkedin)\.)/, "").replace(/^www\./, ""); } catch { return ""; } };
export const siteHost = host;
export const networkOf = (u) => { const h = host(u); return /(^|\.)facebook\.com$|^fb\.(com|me)$/.test(h) ? "facebook" : /(^|\.)instagram\.com$/.test(h) ? "instagram" : /(^|\.)youtube\.com$|^youtu\.be$/.test(h) ? "youtube" : /(^|\.)linkedin\.com$/.test(h) ? "linkedin" : /(^|\.)(twitter|x|tiktok|snapchat|telegram|whatsapp)\.com$|^wa\.me$|^t\.me$/.test(h) ? "other" : null; };
export const NOT_OWN_SITE = /(^|\.)(easyschools\.org|google\.[a-z.]+|goo\.gl|bit\.ly|linktr\.ee|openstreetmap\.org|wikipedia\.org|britishcouncil\.org(\.eg)?)$/;
// Returns the page/channel/profile address of the place itself, or null for share links, posts, groups, videos and bare home pages.
export function cleanSocial(net, u) {
  const c = cleanUrl(u); if (!c || networkOf(c) !== net) return null;
  const x = new URL(c); const seg = x.pathname.split("/").filter(Boolean); const s0 = (seg[0] || "").toLowerCase();
  if (net === "facebook") {
    if (!seg.length || /^fb\.me$/.test(host(c))) return null;
    if (s0 === "profile.php") { const id = x.searchParams.get("id"); return /^\d+$/.test(id || "") ? `https://www.facebook.com/profile.php?id=${id}` : null; }
    if (/^(share|sharer|sharer\.php|groups|login|login\.php|l\.php|hashtag|events|watch|story\.php|photo\.php|photo|permalink\.php|dialog|plugins|home\.php|search|marketplace|reel|stories|help|policies)$/.test(s0)) return null;
    const keep = s0 === "p" || s0 === "people" ? seg.slice(0, s0 === "people" ? 3 : 2) : s0 === "pages" ? seg.slice(0, 3) : seg.slice(0, 1);
    if ((s0 === "p" || s0 === "people") && keep.length < 2) return null;
    if (s0 === "pages" && seg[1] === "category") { const id = (seg[3] || "").match(/-(\d{6,})$/); return id ? `https://www.facebook.com/profile.php?id=${id[1]}` : null; } // "/pages/category/<kind>/<name>-<page id>": keep the page, by its id
    if (s0 === "pages" && !(keep.length === 3 && /^\d+$/.test(keep[2]))) return null;
    return `https://www.facebook.com/${keep.join("/")}`;
  }
  if (net === "instagram") return !seg.length || /^(p|reel|reels|explore|stories|tv|accounts|share)$/.test(s0) ? null : `https://www.instagram.com/${seg[0]}/`;
  if (net === "youtube") return host(c) === "youtu.be" || !seg.length ? null : /^(channel|c|user)$/.test(s0) && seg[1] ? `https://www.youtube.com/${seg[0]}/${seg[1]}` : s0.startsWith("@") ? `https://www.youtube.com/${seg[0]}` : seg.length === 1 && !/^(watch|results|playlist|embed|feed|shorts|live|channel|c|user|hashtag|gaming|premium|music)$/.test(s0) && !x.search ? `https://www.youtube.com/${seg[0]}` : null;
  if (net === "linkedin") return /^(company|school|in|showcase)$/.test(s0) && seg[1] ? `https://www.linkedin.com/${s0}/${seg[1]}` : null;
  return null;
}
// Puts every link of a record in the right slot. Returns counters of what was changed.
export function cleanLinks(rec) {
  const st = { websiteMoved: 0, websiteDropped: 0, socialDropped: 0, socialMoved: 0, socialCleaned: 0, admissionDropped: 0 };
  const social = {}; const loose = [];
  for (const [k, v] of Object.entries(rec.social || {})) {
    if (!v) continue; const c = cleanUrl(v);
    if (!c) { // OpenStreetMap lets contact:facebook hold a bare page name
      const handle = String(v).replace(/^https?:\/\//, "").replace(/^@/, "");
      if (k === "facebook" && /^[A-Za-z0-9.]{5,50}$/.test(handle) && !/\.(com|net|org|eg|edu)$/i.test(handle)) { social.facebook ||= `https://www.facebook.com/${handle}`; st.socialCleaned++; } else st.socialDropped++;
      continue;
    }
    const net = networkOf(c);
    if (net && net !== "other") { const good = cleanSocial(net, c); if (!good) { st.socialDropped++; continue; } if (net !== k) st.socialMoved++; else if (good !== v) st.socialCleaned++; if (!social[net]) social[net] = good; }
    else if (net === "other") st.socialDropped++;
    else { loose.push(c); st.socialMoved++; } // a normal site stored in a social slot
  }
  let site = cleanUrl(rec.website);
  if (rec.website && !site) st.websiteDropped++;
  if (site) { const net = networkOf(site); if (net) { const good = net !== "other" ? cleanSocial(net, site) : null; if (good && !social[net]) { social[net] = good; st.websiteMoved++; } else st.websiteDropped++; site = null; } else if (NOT_OWN_SITE.test(host(site))) { site = null; st.websiteDropped++; } }
  if (!site) site = loose.find((u) => !NOT_OWN_SITE.test(host(u))) || null;
  rec.website = site; rec.social = social;
  if (rec.admission?.url) { const a = cleanUrl(rec.admission.url); if (!a || networkOf(a) || NOT_OWN_SITE.test(host(a))) { const { url: _u, ...rest } = rec.admission; rec.admission = Object.keys(rest).length ? rest : null; st.admissionDropped++; } else rec.admission.url = a; }
  return st;
}
export const EMAIL_RE = /^[^\s@;,]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
export const JUNK_EMAIL = /@(mailinator|example|test|yopmail|guerrillamail|tempmail|sharklasers)\.|^(test|asdf|aaa+|xxx+|none?|no-?reply|noemail)@/i;
export const cleanEmail = (e) => { const c = String(e || "").split(/[;,\s\/]+/).map((x) => x.trim()).find((x) => EMAIL_RE.test(x) && !JUNK_EMAIL.test(x)); return c || null; };

// ───────────────────────── fees ─────────────────────────
export const FEE_MIN = 500, FEE_MAX = 2_000_000; // EGP per year; outside this a figure is a typo or a different unit
export const feeOk = (n) => Number.isFinite(n) && n >= FEE_MIN && n <= FEE_MAX;
// Fees quoted in a foreign currency (USD, EUR, GBP…) are never converted; a yearly figure above 100,000 of any of them is a mislabelled EGP amount.
export const FOREIGN_FEE_MIN = 100, FOREIGN_FEE_MAX = 100_000;
// Fees fixed for a whole category by a ministerial decree (data/category-fees.json). Government-school fees are a few hundred
// pounds, below the plausibility floor used for listing data, so these lines have their own floor.
export const CATEGORY_FEE_NOTE = "رسوم موحّدة بقرار وزاري", CATEGORY_FEE_MIN = 100;
export const isCategoryFee = (f) => typeof f.note === "string" && f.note.startsWith(CATEGORY_FEE_NOTE);
export const feeLineOk = (f) => f.amount > 0 && (!f.currency || f.currency === "EGP" ? feeOk(f.amount) || (isCategoryFee(f) && f.amount >= CATEGORY_FEE_MIN && f.amount <= FEE_MAX) : /^[A-Z]{3}$/.test(f.currency) && f.amount >= FOREIGN_FEE_MIN && f.amount <= FOREIGN_FEE_MAX);
export const currency = (u) => { const s = String(u || "").trim().toUpperCase(); return !s || /^EG[PY]$|^LE$|^L\.E\.?$/.test(s) ? "EGP" : /^[A-Z]{3}$/.test(s) ? s : null; };

// ───────────────────────── junk / not a place to apply to ─────────────────────────
const SCHOOLISH = /مدرس[ةه]|مدارس|school|حضان|nursery|روض[ةه]|رياض [أا]طفال|kg\b|kindergarten|pre-?school|كلي[ةه]|college|جامع[ةه]|university|معهد|institute/i;
const JUNK = [
  ["closed", /تم [إا]غلاق|مغلق[ةه]?\s*(نهائي|$|\))|permanently closed|\(closed\)/i],
  ["test", /(^|\s)(test|testing|demo|dummy|lorem|asdf+|xxx+)(\s|$)|تجرب[ةه] |^تجرب[ةه]$|تيست/i],
  ["driving", /driving|قياد[ةه] السيارات|تعليم القياد[ةه]|لتعليم السواق[ةه]/i],
  ["worship", /^(مسجد|جامع |كنيس[ةه]|mosque|church)\b/i],
  ["care-home", /دار [أا]يتام|[أا]يتام$|orphan|دار [إا]يواء|رعاي[ةه] الكبار|مسنين|قري[ةه] ال[أا]طفال/i],
  ["therapy", /علاج طبيع[يى]|عيوب النطق|physiotherapy|speech therapy|clinic|عياد[ةه]|مستشفى|hospital|طب الطيران/i],
  ["training", /معهد التدريب|مركز تدريب|training (institute|cent(er|re))|دروس خصوصي[ةه]|tutoring|مركز تعليمي|كورسات|courses|المدرس[ةه] الصيفي[ةه]|summer (school|camp)|تنمي[ةه] مهارات/i],
  ["camp", /\bcamp\b|كامب$/i],
  ["facility", /مكتب[ةه] |^مكتب[ةه]|\blibrary\b|^قاع[ةه] |\bhall$|^reception$|^room \d+$|playground|^[إا]دار[ةه] |\bhostel\b|^رواق |^ruwaq /i],
  ["quran-centre", /^دار .*(تحفيظ|لتعليم) القر[آاء]+ن|^(مركز|مكتب) .*تحفيظ/i],
];
const ASSOC = /^(جمعي[ةه]|م[ؤو]سس[ةه]) /; // associations and foundations listed among nurseries
// Returns the reason a record is not an education place a parent can apply to, or null when it is fine.
export function junkReason(rec) {
  const names = [rec.nameAr, rec.nameEn].filter(Boolean).map((s) => s.trim());
  const longest = names.reduce((a, b) => (b.length > a.length ? b : a), "");
  if (longest.length < 4) return "short-name";
  if (!/[a-z\u0621-\u064A]{2}/i.test(longest)) return "no-letters";
  const nm = names.join(" | ");
  for (const [why, re] of JUNK) if (names.some((n) => re.test(n))) { if ((why === "facility" || why === "therapy" || why === "camp") && /مدرس[ةه]|school|حضان[ةه]|nursery/i.test(nm)) continue; return why; }
  if (names.some((n) => ASSOC.test(n)) && !/حضان|nursery|مدرس|school|روض/i.test(nm) && !/تدخل المبكر|تعليمي|توحد|احتياجات|الصم|مكفوف|[إا]عاق[ةه]/.test(nm)) return "association";
  if (/(^|\s)(سنتر|center|centre)(\s|$)/i.test(nm) && !SCHOOLISH.test(names.map((n) => n.replace(/^مدرس[ةه]\s+/, "")).join(" | ")) && !/learning|تعلم|تعليم|kids|كيدز|[أا]طفال|child|baby|بيبي|احتياجات|special/i.test(nm)) return "centre";
  return null;
}

// ───────────────────────── type / kind inference from a name ─────────────────────────
export const AZHAR_RE = /[أا]زهر|azhar/i;
const has = (s, re) => re.test(s);
export function classify(t) {
  const n = `${t.name || ""} ${t["name:ar"] || ""} ${t["name:en"] || ""}`;
  const a = t.amenity, b = t.building;
  const higherName = has(n, /المعهد العال[يى]|معهد عال|معاهد عليا|higher? institute/i) || (!a && has(n, /جامع[ةه]|university/i));
  let kind = a === "kindergarten" || a === "childcare" || b === "kindergarten" || has(n, /حضان|nursery|nursry|pre-?school|kindergarten|روض[ةه]|رياض [أا]طفال|day ?care/i) ? "nursery" : a === "university" || a === "college" || b === "university" || b === "college" || higherName ? "higher" : "school";
  if (kind === "nursery" && (a === "school" || !a) && has(n, /مدرس[ةه]|مدارس|\bschools?\b/i) && !has(n, /حضان|nursery|nursry|pre-?school|kindergarten|day ?care/i)) kind = "school";
  let type = null;
  if (kind === "school") {
    if (has(n, /[أا]زهر|azhar|معهد .*(ابتدائي|إعدادي|اعدادي|ثانوي)/i)) type = "azhar";
    else if (has(n, /international|الدولي|دولية|american|british|canadian|german|deutsche|french|française|IGCSE/i)) type = "intl";
    else if (has(n, /الرسمي[ةه]|رسمي[ةه] للغات|رسمي[ةه] لغات|تجريبي|experimental|governmental language|official language/i)) type = "exp";
    else if (has(n, /لغات|language/i)) type = "lang";
    else if (has(n, /الخاصة|خاصة|خاصه|private/i)) type = "private";
    else if (has(n, /الابتدائي|الإعدادي|الاعدادي|الثانوي|ابتدائي|إبتدائي|إعدادي|اعدادي|ثانوي|primary|preparatory|secondary/i)) type = "gov";
  }
  const stages = [];
  if (kind === "school") {
    if (has(n, /ابتدائي|إبتدائي|primary|elementary/i)) stages.push("primary");
    if (has(n, /إعدادي|اعدادي|preparatory|middle/i)) stages.push("prep");
    if (has(n, /ثانوي|secondary|high school/i)) stages.push("secondary");
  }
  const gender = has(n, /بنات|girls/i) && !has(n, /بنين|boys/i) ? "girls" : has(n, /بنين|boys/i) && !has(n, /بنات|girls/i) ? "boys" : null;
  return { kind, type, stages, gender };
}

// ───────────────────────── name keys for duplicate matching ─────────────────────────
const GENERIC = new Set("school schools the of in at for and el al de du la le des egypt s مدرسه مدارس مجمع معهد معاهد في و سكول سكولز فرع branch campus تعليم co ltd بمدرسه فصول".split(" "));
const AREA_WORDS = {
  "fifth-settlement": ["القاهره الجديده", "التجمع الخامس", "التجمع", "new cairo", "fifth settlement", "5th settlement"],
  "first-third-settlement": ["القاهره الجديده", "التجمع الاول", "التجمع الثالث", "التجمع", "new cairo", "first settlement"],
  rehab: ["القاهره الجديده", "الرحاب", "new cairo", "al rehab", "el rehab", "rehab"], madinaty: ["مدينتي", "madinaty"], shorouk: ["مدينه الشروق", "الشروق", "el sherouq city", "el shorouk city", "shorouk city", "el shorouk", "el sherouk", "shorouk"],
  "nasr-city": ["مدينه نصر", "nasr city"], heliopolis: ["مصر الجديده", "هليوبوليس", "heliopolis"], "nozha-sheraton": ["النزهه", "شيراتون", "nozha", "sheraton"], maadi: ["المعادي", "maadi"],
  mokattam: ["المقطم", "mokattam", "mokatam"], katameya: ["القطاميه", "katameya", "kattameya"], "new-capital-badr": ["العاصمه الاداريه", "new capital"], "zeitoun-kobba": ["الزيتون", "حدايق القبه"],
  "ain-shams-matareya": ["عين شمس", "المطريه"], shubra: ["شبرا"], "helwan-15may": ["حلوان", "بحلوان", "helwan"],
};
const WEAK = new Set("british american english french german canadian egyptian modern new بريطانيه بريطاني امريكيه امريكي انجليزيه فرنسيه المانيه كنديه مصريه حديثه جديده".split(" "));
const latinFold = (t) => t.replace(/(.)\1+/g, "$1").replace(/ou/g, "u").replace(/ee/g, "i").replace(/ph/g, "f").replace(/y$/, "i").replace(/q/g, "k");
const lev1 = (a, b) => { // true when edit distance ≤ 1
  if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  return la === lb ? a.slice(i + 1) === b.slice(i + 1) : la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
};
const tokEq = (a, b) => a === b || (/^[a-z]/.test(a) && /^[a-z]/.test(b) && a.length >= 5 && b.length >= 5 && lev1(latinFold(a), latinFold(b)));
export function nameKey(raw, area) {
  let s = String(raw || "");
  // Acronyms add nothing: "(NCBIS)", "- BICC", and a trailing all-caps token spelled by the initials of the other words.
  s = s.replace(/\(\s*[A-Z][A-Za-z.]{1,7}(\s+[Ss]chools?)?\s*\)/g, " ").replace(/[-–—_]\s*[A-Z][A-Z.İ]{1,7}(?=\s|$)/g, " ");
  const words = s.split(/[\s\-–—_()/,.]+/).filter(Boolean);
  if (words.length > 2) { const last = words[words.length - 1]; if (/^[A-Z]{2,8}$/.test(last)) { const ini = words.slice(0, -1).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0].toUpperCase()).join(""); let i = 0; for (const ch of ini) if (ch === last[i]) i++; if (i === last.length) s = words.slice(0, -1).join(" "); } }
  let f = " " + fold(s) + " ";
  const k = { gender: null, stages: new Set(), track: new Set(), tclass: "", marks: [], nursery: false, seq: [], raw: plainName(s) };
  if (/ (رياض|روضه|فصول رياض) (ال)?اطفال /.test(f) || / (فصول )?رياض (ال)?اطفال /.test(f)) { k.nursery = true; f = f.replace(/ (فصول )?(رياض|روضه) (ال)?اطفال /g, " "); }
  if (/ pre school /.test(f)) { k.nursery = true; f = f.replace(/ pre school /g, " "); }
  if (/ (لل|ال)?تعليم (ال)?اساسي /.test(f)) { k.stages.add("E"); f = f.replace(/ (لل|ال)?تعليم (ال)?اساسي /g, " "); }
  let g = f; for (const w of AREA_WORDS[area] || []) g = g.replace(new RegExp(` (ب|في )?${w} `, "g"), " ");
  const types = new Set();
  const parse = (str, into, keepCountry = false) => {
    for (let t of str.trim().split(/\s+/).filter(Boolean)) {
      if (t === "للغات") t = "لغات";
      else if (/^[\u0621-\u064A]/.test(t)) t = t.replace(/^(وال|بال|لل|ال)(?=.{2,})/, "");
      if (GENERIC.has(t) && !(keepCountry && t === "egypt")) continue;
      if (/^(بنين|بنون|ولاد|اولاد|boys?)$/.test(t)) { k.gender = k.gender === "G" ? "X" : "B"; continue; }
      if (/^(بنات|فتيات|girls?)$/.test(t)) { k.gender = k.gender === "B" ? "X" : "G"; continue; }
      if (/^(مشترك|مشتركه|mixed)$/.test(t)) continue;
      if (/^ابتدا|^(primary|elementary)$/.test(t)) { k.stages.add("P"); continue; }
      if (/^اعداد|^(preparatory|prep|middle)$/.test(t)) { k.stages.add("M"); continue; }
      if (/^ثانو|^secondary$/.test(t)) { k.stages.add("S"); continue; }
      if (/^(صناع|تجاري|فنيه?$|فندق|زراع|عسكر|رياضيه?$|ميكانيك|معماري)|^(technical|commercial|industrial|military|hotel|hotelier|vocational|mechanical)$/.test(t)) { k.track.add(/^[a-z]/.test(t) ? ({ technical: "فن", commercial: "تجار", industrial: "صناع", military: "عسكر", hotel: "فندق", hotelier: "فندق", vocational: "فن", mechanical: "ميكان" })[t] : t.replace(/(يه|ي|ه)$/, "").slice(0, 5)); continue; }
      if (/^(لغات|language|languages|langues)$/.test(t)) { types.add("L"); continue; }
      if (/^(خاص|خاصه|private)$/.test(t)) { types.add("V"); continue; }
      if (/^(دولي|دوليه|international|internationale|internationa|intl|انترناشيونال|انترناشونال)$/.test(t)) { types.add("I"); continue; }
      if (/^(تجريبي|تجريبيه|رسمي|رسميه|experimental|official|offical|governmental)$/.test(t)) { types.add("X"); continue; }
      if (/^(ازهري|ازهريه|ازهر|azhar|azhari|azharian)$/.test(t)) { types.add("Z"); continue; }
      if (/^(حضانه|حضانات|روضه|nursery|nursry|nusery|preschool|preschools|kindergarten|kg|daycare)$/.test(t)) { k.nursery = true; continue; }
      if (/^[\u0621-\u064A]$/.test(t) || /^\d+$/.test(t) || /^[\u0621-\u064A]\d$/.test(t)) { k.marks.push(t); continue; }
      into.push(t);
    }
  };
  parse(g, k.seq);
  // A name made only of a nationality or "modern" ("British School", "المدرسة الأمريكية") is told apart by its place words, so they stay.
  const reset = () => { k.seq = []; k.gender = null; k.stages = new Set(/ (لل|ال)?تعليم (ال)?اساسي /.test(" " + fold(s) + " ") ? ["E"] : []); k.track = new Set(); k.marks = []; types.clear(); };
  if (k.seq.length && k.seq.every((t) => WEAK.has(t))) { reset(); parse(f, k.seq, true); }
  if (!k.seq.length) { k.gender = null; k.stages = new Set(/ (لل|ال)?تعليم (ال)?اساسي /.test(" " + fold(s) + " ") ? ["E"] : []); k.track = new Set(); k.marks = []; types.clear(); parse(f, k.seq); } // the area name is the name itself
  k.tclass = types.has("Z") ? "Z" : types.has("I") ? "I" : types.has("X") ? "X" : types.has("L") ? "L" : types.has("V") ? "V" : "";
  k.marks.sort(); k.stageKey = [...k.stages].sort().join(""); k.trackKey = [...k.track].sort().join("+"); k.markKey = k.marks.join("+");
  return k;
}
const TYPE_CLASS = { intl: "I", lang: "L", private: "V", exp: "X", gov: "G", azhar: "Z" };
// Compares two name keys. ordered = same core words in the same order; set = same words in any order; sub = one core inside the other.
export function compareKeys(a, b) {
  if (!a.seq.length || !b.seq.length) return null;
  const hard = (a.gender && b.gender && a.gender !== b.gender) || a.trackKey !== b.trackKey || a.markKey !== b.markKey || (a.stageKey && b.stageKey && a.stageKey !== b.stageKey) || (a.tclass && b.tclass && a.tclass !== b.tclass);
  if (hard) return null;
  const ordered = a.seq.length === b.seq.length && a.seq.every((t, i) => tokEq(t, b.seq[i]));
  const [sm, lg] = a.seq.length <= b.seq.length ? [a.seq, b.seq] : [b.seq, a.seq];
  const used = new Set(); let hit = 0;
  for (const t of sm) { const j = lg.findIndex((u, i) => !used.has(i) && tokEq(t, u)); if (j >= 0) { used.add(j); hit++; } }
  const sub = hit === sm.length, set = sub && sm.length === lg.length, jac = hit / (sm.length + lg.length - hit);
  const soft = (a.gender || "") !== (b.gender || "") || a.stageKey !== b.stageKey;
  return { ordered, set, sub, jac, soft, typeGap: a.tclass !== b.tclass, small: sm.length, strong: sm.some((t) => t.length >= 3) };
}
// True when two names are the same words but say different things about gender, stage, track, shift or type:
// then the two records are different sections/branches of one institution and must never be merged.
export function sameCoreConflict(a, b) {
  if (!a.seq.length || a.seq.length !== b.seq.length) return false;
  const used = new Set(); for (const t of a.seq) { const j = b.seq.findIndex((u, i) => !used.has(i) && tokEq(t, u)); if (j < 0) return false; used.add(j); }
  return !!((a.gender && b.gender && a.gender !== b.gender) || (a.tclass && b.tclass && a.tclass !== b.tclass) || (a.stageKey && b.stageKey && a.stageKey !== b.stageKey) || a.trackKey !== b.trackKey || a.markKey !== b.markKey);
}
export const typeClassOf = (rec) => TYPE_CLASS[rec.type] || "";

// ───────────────────────── completeness ─────────────────────────
// Decision-critical fields and their weight. A field that does not apply to a kind is left out and the score is rescaled to 0-100.
export const FIELDS = {
  fees: { w: 20, kinds: ["school", "nursery"], has: (s) => (s.fees || []).length > 0 || !!s.feeRange },
  phone: { w: 15, kinds: ["school", "nursery", "higher"], has: (s) => (s.phones || []).some((p) => !LEGACY_PHONE.test(p)) },
  coordinates: { w: 10, kinds: ["school", "nursery", "higher"], has: (s) => s.lat != null && s.lng != null },
  address: { w: 5, kinds: ["school", "nursery", "higher"], has: (s) => !!s.address },
  stages: { w: 10, kinds: ["school"], has: (s) => (s.stages || []).length > 0 || !!s.grades },
  curricula: { w: 10, kinds: ["school"], has: (s) => (s.curricula || []).length > 0 },
  type: { w: 10, kinds: ["school"], has: (s) => !!s.type },
  admission: { w: 10, kinds: ["school", "nursery", "higher"], has: (s) => !!s.admission?.url },
  web: { w: 10, kinds: ["school", "nursery", "higher"], has: (s) => !!s.website || Object.values(s.social || {}).some(Boolean) },
};
export function completeness(s) {
  let got = 0, all = 0;
  for (const f of Object.values(FIELDS)) if (f.kinds.includes(s.kind)) { all += f.w; if (f.has(s)) got += f.w; }
  return all ? Math.round((got / all) * 100) : 0;
}

// ── external ratings ────────────────────────────────────────────────────────
// An aggregate rating published by another site (never our own, never review texts). It is only kept when enough
// people rated (count >= 5) and the value is on a 1-5 scale, and it always carries its source, page URL and date.
// It does not enter completeness and is not used in sorting.
export const RATING_MIN_COUNT = 5;
// EasySchools seeds its listings with about 25 ratings each (1,507 of 1,520 nurseries and 685 of 1,745 schools show exactly 25),
// so a rating from that source only means something well above that floor.
export const EASYSCHOOLS_RATING_MIN_COUNT = 100;
export const ratingOk = (r) => !!r && typeof r.value === "number" && r.value >= 1 && r.value <= 5 && Number.isInteger(r.count) && r.count >= RATING_MIN_COUNT && typeof r.source === "string" && !!r.source && /^https?:\/\//.test(r.url || "") && /^\d{4}-\d{2}-\d{2}$/.test(r.date || "");
// Of two ratings for one place (two listing rows merged into one record) the one more people rated wins.
export const betterRating = (a, b) => (!ratingOk(b) ? (ratingOk(a) ? a : null) : !ratingOk(a) ? b : b.count > a.count ? b : a);
