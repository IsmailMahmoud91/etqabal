export type Source = { name: string; url: string; date: string; license?: string };
export type Fee = { grade: string; amount: number; currency?: string; year: string; note?: string; sourceUrl: string };
export type Status = "reviewed" | "auto" | "stale";
export type SchoolType = "gov" | "exp" | "private" | "lang" | "intl" | "azhar" | null;
export type Kind = "school" | "nursery" | "higher";
// External aggregate rating, copied as-is from a named source (never Etqabal's own).
export type Rating = { value: number; count: number; source: string; url: string; date: string };
// Reviews written on Etqabal itself. See lib/reviews.ts for where they are read and sent.
export type Relation = "parent" | "student" | "graduate";
export type AspectKey = "teaching" | "teachers" | "admin" | "facilities" | "activities" | "value";
export type Review = {
  id: string; slug: string; relation: Relation; schoolYear: string; stage: string; rating: number; aspects: Partial<Record<AspectKey, number>>;
  title: string; text: string; pros?: string | null; cons?: string | null; helpful: number; date: string; reply?: { text: string; date: string } | null;
};
export type ReviewDraft = Pick<Review, "slug" | "relation" | "schoolYear" | "stage" | "rating" | "aspects" | "title" | "text" | "pros" | "cons"> & { consent: true };
export type School = {
  id: string; slug: string; nameAr: string | null; nameEn: string | null; kind: Kind; type: SchoolType; typeAuto: boolean;
  stages: string[]; gender: "boys" | "girls" | "mixed" | null; curricula: string[]; area: string;
  lat: number | null; lng: number | null; address: string | null; phones: string[]; email: string | null; website: string | null;
  social: Record<string, string | null | undefined>; grades: { from: string; to: string } | null; fees: Fee[]; feeRange?: { min: number; max: number; unit: string; source: string; updated: string } | null; district?: string | null;
  admission: { status?: "open" | "closed"; url?: string; note?: string; opens?: string } | null;
  about: string | null; rating?: Rating | null; completeness?: number; bare?: boolean; preview?: string | null; fbPic?: string | null; features: string[]; sources: Source[]; status: Status; checked: string; curated?: boolean;
};
// `city` is a slug from data/cities.json. Areas generated from a source's districts (Greater Cairo import) have wave 5 and no boxes.
export type Area = { slug: string; nameAr: string; nameEn: string; city: string; wave: number; boxes: number[][] };
export type City = { slug: string; nameAr: string };
