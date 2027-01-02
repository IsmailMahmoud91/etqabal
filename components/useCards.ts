"use client";
import { useEffect, useState } from "react";
import { unpack, type CardSchool, type PackedCard } from "@/lib/labels";
import { CARDS_URL } from "@/lib/site";
// The slim records of every place, fetched once per visit from a static file (the results and compare pages work on them).
export type NameOnly = { name: string; area: string; kind: string };
type Data = { cards: CardSchool[]; names: NameOnly[] };
const KINDS: Record<string, string> = { s: "school", n: "nursery", h: "higher" };
let cache: Data | null = null, pending: Promise<Data> | null = null;
const load = () => (pending ||= fetch(CARDS_URL).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
  .then((d: { c: PackedCard[]; b: [string, string, string][] }) => (cache = { cards: d.c.map(unpack), names: d.b.map(([name, area, k]) => ({ name, area, kind: KINDS[k] })) })).catch((e) => { pending = null; throw e; }));
const NO: NameOnly[] = [];
export function useCards() {
  const [data, setData] = useState<Data | null>(cache);
  const [error, setError] = useState(false); const [tries, setTries] = useState(0);
  useEffect(() => { if (data) return; let live = true; setError(false); load().then((l) => { if (live) setData(l); }, () => { if (live) setError(true); }); return () => { live = false; }; }, [data, tries]);
  return { cards: data?.cards || null, names: data?.names || NO, error, retry: () => setTries((n) => n + 1) };
}
