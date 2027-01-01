"use client";
import { useEffect, useState } from "react";
import { unpack, type CardSchool, type PackedCard } from "@/lib/labels";
import { CARDS_URL } from "@/lib/site";
// The slim records of every place, fetched once per visit from a static file (the results and compare pages work on them).
// They used to be embedded in the page itself; with all of Greater Cairo that made the page several MB.
let cache: CardSchool[] | null = null, pending: Promise<CardSchool[]> | null = null;
const load = () => (pending ||= fetch(CARDS_URL).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((l: PackedCard[]) => (cache = l.map(unpack))).catch((e) => { pending = null; throw e; }));
export function useCards() {
  const [cards, setCards] = useState<CardSchool[] | null>(cache);
  const [error, setError] = useState(false); const [tries, setTries] = useState(0);
  useEffect(() => { if (cards) return; let live = true; setError(false); load().then((l) => { if (live) setCards(l); }, () => { if (live) setError(true); }); return () => { live = false; }; }, [cards, tries]);
  return { cards, error, retry: () => setTries((n) => n + 1) };
}
