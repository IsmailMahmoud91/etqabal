export type Source = { name: string; url: string; date: string; license?: string };
export type Fee = { grade: string; amount: number; currency?: string; year: string; note?: string; sourceUrl: string };
export type Status = "reviewed" | "auto" | "stale";
export type SchoolType = "gov" | "exp" | "private" | "lang" | "intl" | "azhar" | null;
export type Kind = "school" | "nursery" | "higher";
export type School = {
  id: string; slug: string; nameAr: string | null; nameEn: string | null; kind: Kind; type: SchoolType; typeAuto: boolean;
  stages: string[]; gender: "boys" | "girls" | "mixed" | null; curricula: string[]; area: string;
  lat: number | null; lng: number | null; address: string | null; phones: string[]; email: string | null; website: string | null;
  social: Record<string, string | null | undefined>; grades: { from: string; to: string } | null; fees: Fee[]; feeRange?: { min: number; max: number; unit: string; source: string; updated: string } | null; district?: string | null;
  admission: { status?: "open" | "closed"; url?: string; note?: string; opens?: string } | null;
  about: string | null; preview?: string | null; fbPic?: string | null; features: string[]; sources: Source[]; status: Status; checked: string; curated?: boolean;
};
export type Area = { slug: string; nameAr: string; nameEn: string; wave: number; boxes: number[][] };
