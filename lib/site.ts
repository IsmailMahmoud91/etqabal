// Constants that both server and client code may import (no data files here).
export const REPO = "https://github.com/IsmailMahmoud91/etqabal";
export const SITE = "https://ismailmahmoud91.github.io/etqabal";
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
// Where the slim card records are served from (emitted by app/data/cards.json/route.ts at build time).
export const CARDS_URL = `${BASE}/data/cards.json`;
