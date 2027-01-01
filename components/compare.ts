"use client";
import { useCallback, useSyncExternalStore } from "react";
// The compare list lives in the browser only (localStorage): up to 3 places, shared by cards, the tray and the compare page.
const KEY = "etqabal.compare", NAMES = "etqabal.compare.names", EVT = "etqabal:compare";
export const MAX = 3;
const raw = () => { try { return localStorage.getItem(KEY) || "[]"; } catch { return "[]"; } };
const parse = (r: string): string[] => { try { const l = JSON.parse(r); return Array.isArray(l) ? l.filter((x) => typeof x === "string").slice(0, MAX) : []; } catch { return []; } };
export const readList = () => parse(raw());
export const readNames = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(NAMES) || "{}") || {}; } catch { return {}; } };
export const writeList = (l: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, MAX))); } catch {} window.dispatchEvent(new Event(EVT)); };
const subscribe = (cb: () => void) => { window.addEventListener(EVT, cb); window.addEventListener("storage", cb); return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); }; };
export function useCompare() {
  const r = useSyncExternalStore(subscribe, raw, () => "[]");
  const list = parse(r);
  const toggle = useCallback((slug: string, name?: string) => {
    const l = readList();
    if (l.includes(slug)) return writeList(l.filter((x) => x !== slug));
    if (l.length >= MAX) return;
    if (name) { try { localStorage.setItem(NAMES, JSON.stringify({ ...readNames(), [slug]: name })); } catch {} }
    writeList([...l, slug]);
  }, []);
  const clear = useCallback(() => writeList([]), []);
  return { list, toggle, clear, full: list.length >= MAX };
}
