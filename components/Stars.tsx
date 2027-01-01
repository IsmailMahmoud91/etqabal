import type { Rating } from "@/lib/types";
import { fmtRating, ratingCount } from "@/lib/labels";

const D = "M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z";
export function Star({ size = 16, on = true }: { size?: number; on?: boolean }) {
  return <svg className={`star${on ? " star-on" : ""}`} viewBox="0 0 20 20" width={size} height={size} aria-hidden="true"><path d={D} /></svg>;
}
// Five stars, filled up to `value` (fractions allowed). Decorative: the number is always written next to it.
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const row = (on: boolean) => [1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} on={on} />);
  return <span className="stars" aria-hidden="true" style={{ width: size * 5 }}>{row(false)}<span className="stars-fill" style={{ width: `${Math.max(0, Math.min(5, value)) * 20}%` }}><span style={{ width: size * 5 }}>{row(true)}</span></span></span>;
}
// One compact line for an external rating. The source name is always part of it.
export function RatingLine({ r, full }: { r: Rating; full?: boolean }) {
  return <span className="rate"><Star size={15} /><b>{fmtRating(r.value)}</b><small>{full ? "من 5 · " : ""}{ratingCount(r.count)} على {r.source}</small></span>;
}
