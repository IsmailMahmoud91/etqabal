// Server-side only: the slim card records. Do not import from a client component (it would pull the full data file into the browser bundle).
import { schools } from "@/lib/data";
import { slim } from "@/lib/labels";
export const cards = schools.map(slim);
export const cardOf = (slug: string) => cards.find((c) => c.slug === slug);
