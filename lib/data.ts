import schoolsJson from "@/data/generated/schools.json";
import statsJson from "@/data/generated/stats.json";
import areasJson from "@/data/areas.json";
import type { Area, School } from "./types";
export const schools = schoolsJson as unknown as School[];
export const areas = areasJson as Area[];
export const stats = statsJson as { total: number; curated: number; perArea: Record<string, number>; osmDate: string; built: string };
export const areaName = (slug: string) => areas.find((a) => a.slug === slug)?.nameAr || slug;
export const REPO = "https://github.com/IsmailMahmoud91/etqabal";
