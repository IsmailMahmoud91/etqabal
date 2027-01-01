// General admission-age rule used by Egyptian public schools: age is counted on 1 October of the school year.
// KG1 from 4 years, KG2 from 5, Grade 1 from 6. Private and international schools may differ, so the UI says so.
export function gradeFor(birth: string, schoolYearStart: number): { label: string; stage: string } | null {
  const b = new Date(birth + "T00:00:00Z"); if (isNaN(+b)) return null;
  const ref = new Date(Date.UTC(schoolYearStart, 9, 1));
  let age = ref.getUTCFullYear() - b.getUTCFullYear();
  if (ref.getUTCMonth() < b.getUTCMonth() || (ref.getUTCMonth() === b.getUTCMonth() && ref.getUTCDate() < b.getUTCDate())) age--;
  if (age < 0 || age > 18) return null;
  if (age < 4) return { label: "حضانة", stage: "nursery" };
  if (age === 4) return { label: "KG1", stage: "kg" };
  if (age === 5) return { label: "KG2", stage: "kg" };
  const g = age - 5; if (g > 12) return null;
  return { label: `الصف ${g}`, stage: g <= 6 ? "primary" : g <= 9 ? "prep" : "secondary" };
}
export const nextSchoolYear = (now = new Date()) => (now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());
