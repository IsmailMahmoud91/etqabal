import schoolsJson from "@/data/generated/schools.json";
import statsJson from "@/data/generated/stats.json";
import areasJson from "@/data/areas.json";
import previewsJson from "@/data/generated/previews.json";
import type { Area, School } from "./types";
const previewsRaw = previewsJson as Record<string, string | null>;
const pv = (w: string | null) => { try { return w ? previewsRaw[new URL(w).hostname] || null : null; } catch { return null; } };
// Profile picture of the school's own Facebook page, served by Facebook itself.
const fb = (u?: string | null) => { if (!u) return null; const m = u.match(/facebook\.com\/(?:profile\.php\?id=(\d+)|people\/[^/]+\/(\d+)|pages\/[^/]+\/(\d+)|p\/[^/?#]*?-(\d{6,})|([A-Za-z0-9.\-_]{3,}))/); const id = m && (m[1] || m[2] || m[3] || m[4] || m[5]); return id && !/^(sharer|share|groups|watch|events|hashtag|login|pages|people|p)$/i.test(id) ? `https://graph.facebook.com/${id}/picture?type=large` : null; };
export const schools = (schoolsJson as unknown as School[]).map((s) => ({ ...s, preview: pv(s.website), fbPic: fb(s.social?.facebook) }));
export const areas = areasJson as Area[];
export const stats = statsJson as { total: number; curated: number; perArea: Record<string, number>; osmDate: string; built: string };
export const areaName = (slug: string) => areas.find((a) => a.slug === slug)?.nameAr || slug;
export const REPO = "https://github.com/IsmailMahmoud91/etqabal";
