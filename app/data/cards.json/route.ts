// Emitted by the static export as /data/cards.json: the slim record of every place, in the packed wire format (lib/labels.ts).
import { cards } from "@/components/cards";
import { bare } from "@/lib/data";
import { pack, unpack } from "@/lib/labels";
export const dynamic = "force-static";
const canon = (v: unknown): unknown => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, canon(x)])) : v);
export function GET() {
  const packed = cards.map(pack);
  // The wire format must lose nothing: fail the build if a record does not survive the round trip.
  for (let i = 0; i < cards.length; i++) if (JSON.stringify(canon(unpack(packed[i]))) !== JSON.stringify(canon(cards[i]))) throw new Error(`cards.json: ${cards[i].slug} does not survive pack/unpack`);
  return new Response(JSON.stringify({ c: packed, b: bare.map((s) => [s.nameAr || s.nameEn, s.area, s.kind === "nursery" ? "n" : s.kind === "higher" ? "h" : "s"]) }), { headers: { "content-type": "application/json; charset=utf-8" } });
}
