// Reviews written on Etqabal itself. THE ONLY PLACE TO WIRE A BACKEND:
//   getReviews(slug)   -> read the approved reviews of one place
//   submitReview(draft) -> send a new review
//   markHelpful(id)    -> count a "helpful" vote
// Nothing is connected yet, so real places have no reviews and nothing is sent or stored anywhere (not even in the browser).
import type { AspectKey, Relation, Review, ReviewDraft } from "./types";

export const DEMO_SLUG = "demo";
export const ASPECTS: [AspectKey, string][] = [["teaching", "التعليم"], ["teachers", "المدرسين"], ["admin", "الإدارة والتواصل"], ["facilities", "المباني والنظافة"], ["activities", "الأنشطة"], ["value", "القيمة مقابل المصاريف"]];
export const RELATION: Record<Relation, string> = { parent: "ولي أمر", student: "طالب", graduate: "خريج" };
export const REVIEW_STAGES = ["حضانة", "رياض أطفال", "ابتدائي", "إعدادي", "ثانوي", "جامعة أو معهد"];
export const MIN_TEXT = 50, MIN_TITLE = 5, MAX_TEXT = 2000;
export const NOT_CONNECTED = "التقييمات هتتفعّل قريب. تقييمك ما اتبعتش ولا اتحفظ.";

// Real places: always [] until a backend is connected. The demo page reads its invented reviews from data/reviews-demo.json.
export async function getReviews(slug: string): Promise<Review[]> {
  if (slug === DEMO_SLUG) return ((await import("@/data/reviews-demo.json")).default.reviews as Review[]).map((r) => ({ ...r, slug }));
  return [];
}

export type SubmitResult = { ok: true } | { ok: false; reason: "not-connected" | "error"; message: string };
// Backend later: insert into `reviews` (approved = false) for the signed-in user and return { ok: true }.
export async function submitReview(_draft: ReviewDraft): Promise<SubmitResult> {
  return { ok: false, reason: "not-connected", message: NOT_CONNECTED };
}
// Backend later: store the vote and return true. Until then the count on screen changes for this visit only.
export async function markHelpful(_id: string): Promise<boolean> { return false; }

export type ReviewErrors = Partial<Record<"rating" | "relation" | "schoolYear" | "stage" | "title" | "text" | "consent", string>>;
export type ReviewInput = { rating: number; relation: string; schoolYear: string; stage: string; title: string; text: string; consent: boolean };
export function validateReview(d: ReviewInput): ReviewErrors {
  const e: ReviewErrors = {}, text = d.text.trim(), t = d.title.trim();
  if (!(d.rating >= 1 && d.rating <= 5)) e.rating = "اختار تقييمك العام من 1 لـ 5 نجوم.";
  if (!d.relation) e.relation = "اختار علاقتك بالمكان.";
  if (!d.schoolYear) e.schoolYear = "اختار السنة الدراسية اللي بتتكلم عنها.";
  if (!d.stage) e.stage = "اختار المرحلة.";
  if (t.length < MIN_TITLE) e.title = `اكتب عنوان قصير (${MIN_TITLE} حروف على الأقل).`;
  if (text.length < MIN_TEXT) e.text = `اكتب ${MIN_TEXT} حرف على الأقل عن تجربتك. كتبت ${text.length}.`;
  else if (text.length > MAX_TEXT) e.text = `النص أطول من ${MAX_TEXT} حرف.`;
  if (!d.consent) e.consent = "لازم تأكّد إن التقييم تجربة شخصية حقيقية.";
  return e;
}

export type ReviewSummary = { count: number; avg: number; dist: number[]; aspects: { key: AspectKey; label: string; avg: number; n: number }[] };
// dist[0] is the number of 5-star reviews, dist[4] the number of 1-star reviews.
export function summarize(reviews: Review[]): ReviewSummary | null {
  if (!reviews.length) return null;
  const dist = [5, 4, 3, 2, 1].map((n) => reviews.filter((r) => Math.round(r.rating) === n).length);
  const aspects = ASPECTS.map(([key, label]) => { const v = reviews.map((r) => r.aspects?.[key]).filter((x): x is number => typeof x === "number"); return { key, label, n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 }; }).filter((a) => a.n);
  return { count: reviews.length, avg: reviews.reduce((a, r) => a + r.rating, 0) / reviews.length, dist, aspects };
}
// Flip to true when submitReview really sends. While false, the form says up front that nothing will be sent.
export const REVIEWS_LIVE = false;
