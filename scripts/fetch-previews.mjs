// For every place that has an official website, read the site's own link-preview image (og:image / twitter:image).
// Only the image URL is stored; the picture itself stays on the school's server and is shown as a link preview.
import fs from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const out = root + "data/generated/previews.json";
const schools = JSON.parse(fs.readFileSync(root + "data/generated/schools.json", "utf8"));
const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
const hosts = new Map();
for (const s of schools) { try { const u = new URL(s.website); if (!/facebook|instagram|linktr|wa\.me|google\.|youtube|tiktok|twitter|x\.com/.test(u.hostname)) hosts.set(u.hostname, u.origin + "/"); } catch {} }
const todo = [...hosts].filter(([h]) => !(h in old));
console.log(`websites: ${hosts.size}, to fetch: ${todo.length}`);
const pick = (html, base) => {
  const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
  if (!m) return null;
  try { const u = new URL(m[1].replace(/&amp;/g, "&"), base); return u.protocol === "https:" && /\.(jpe?g|png|webp)(\?|$)/i.test(u.pathname + u.search) ? u.href : null; } catch { return null; }
};
let i = 0, found = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (i < todo.length) {
    const [host, url] = todo[i++];
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(9000), redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (compatible; EtqabalPreview/1.0; +https://github.com/IsmailMahmoud91/etqabal)", accept: "text/html" } });
      const html = r.ok ? (await r.text()).slice(0, 300000) : "";
      old[host] = pick(html, r.url || url); if (old[host]) found++;
    } catch { old[host] = null; }
  }
}));
fs.writeFileSync(out, JSON.stringify(old));
console.log(`previews: ${Object.values(old).filter(Boolean).length} images (${found} new)`);
