/** Pure rules for the family chip filter on long listing pages. */
export type FamilyItem = { category: string; name: string; summary?: string; keywords?: string[] };

/** Unknown or missing ?family= values mean "All", so a bad link never empties the page. */
export function activeFamily(raw: unknown, validSlugs: readonly string[]): string | null {
  return typeof raw === "string" && validSlugs.includes(raw) ? raw : null;
}

export function itemMatches(item: FamilyItem, family: string | null, query: string): boolean {
  if (family && item.category !== family) return false;
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return `${item.name} ${item.summary ?? ""} ${(item.keywords ?? []).join(" ")}`.toLowerCase().includes(term);
}

export function familyCounts(items: readonly FamilyItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const i of items) counts[i.category] = (counts[i.category] ?? 0) + 1;
  return counts;
}

/** One- or two-word chip labels per family; the full family name goes in aria-label/title. */
export const FAMILY_SHORT_LABELS: Record<string, string> = {
  "content-creative": "Creative",
  "marketing-social-media": "Marketing",
  "field-sales": "Field sales",
  "web-development": "Web",
  "testing-qa": "Testing",
  cybersecurity: "Security",
  "ai-automation": "AI",
  "admin-support": "Admin",
};

export const familyShortLabel = (slug: string, fullName: string) => FAMILY_SHORT_LABELS[slug] ?? fullName;
