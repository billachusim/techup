import { campuses, googleReviewUrl, type Campus } from "@/data/campuses";

/**
 * Picks the Google profile a student should review (Bill, 26 Nov 2026): the centre in
 * their own city, from the location saved on their profile ("Awka, Anambra").
 * Only a state: spread students across that state's live profiles (stable per student),
 * so reviews don't all go to Nnewi. No live profile in their city or state: null (hide).
 */
export function reviewCampusFor(location: string | null | undefined, userKey: string, list: Campus[] = campuses): Campus | null {
  const loc = (location ?? "").toLowerCase();
  if (!loc.trim()) return null;
  const live = list.filter((c) => c.googlePlaceId);
  const byCity = live.find((c) => loc.includes(c.city.toLowerCase()));
  if (byCity) return byCity;
  const inState = live.filter((c) => c.state && loc.includes(c.state.toLowerCase()));
  if (!inState.length) return null;
  let h = 0;
  for (const ch of userKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return inState[h % inState.length];
}

export function reviewLinkFor(location: string | null | undefined, userKey: string, list?: Campus[]) {
  const c = reviewCampusFor(location, userKey, list);
  return c ? { campus: c, url: googleReviewUrl(c)! } : null;
}
