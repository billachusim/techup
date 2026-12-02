// Totals for the proof boxes (founder, 2 Dec 2026). Only numbers leave this file.
//  - Total talents: everyone who signed up as a talent (talent_profiles), one per unique email,
//    lower-cased. Students and Slack are not counted.
//  - Businesses supported: every business we have done real work for, our own brands included,
//    each counted once. Source of truth: the Finance Master "Businesses supported" tab, sent by
//    the sheet's businesses sync into supported_businesses; plus any business that reaches
//    "paid" or "repeat" in the Businesses tab/table. The list below is only the fallback until
//    the first sheet sync lands.

/** Fallback only: the sheet tab is the real list. */
export const BUSINESSES_SUPPORTED = [
  // Our own brands are clients too (founder, 2 Dec 2026).
  "Tech Faculty", "Dear Claire", "Social Faculty", "Aboutbot", "Gadget Prices NG",
  // External clients with delivered work.
  "Bfine Group", "ReEngage Africa", "DatePadi", "Jennifer Spa Abuja", "Kelmoor", "Moxie Homes and Properties",
  "Mr Cornel", "NetBeauty Africa", "Odogwu St Martin Tiling", "Robin Chuks", "Royal Eagles Tutoring", "TAS Hubs Awka",
];

const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Unique talents: emails counted once (case-insensitive); rows without an email count by id. Exported for tests. */
export function countTalents(rows: { id: string; email: string | null }[]): number {
  return new Set(rows.map((r) => (r.email?.trim() ? `e:${r.email.trim().toLowerCase()}` : `id:${r.id}`))).size;
}

/** Distinct businesses across the list and the database names. Exported for tests. */
export function countBusinesses(listed: string[], fromDb: string[]): number {
  return new Set([...listed, ...fromDb].map(key).filter(Boolean)).size;
}

export async function proofTotals(): Promise<{ totalTalents: number | null; businessesSupported: number | null }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let totalTalents: number | null = null;
  let businessesSupported: number | null = null;
  try {
    const rows: { id: string; email: string | null }[] = [];
    for (const table of ["talent_profiles"] as const) {
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabaseAdmin.from(table).select("id, email").range(from, from + 999);
        if (error) throw error;
        rows.push(...((data ?? []) as { id: string; email: string | null }[]));
        if (!data || data.length < 1000) break;
      }
    }
    totalTalents = countTalents(rows);
  } catch { console.error("Proof totals: talent count unavailable"); }
  try {
    const { data, error } = await supabaseAdmin.from("businesses").select("name").in("stage", ["paid", "repeat"]).limit(5000);
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: sheet } = await (supabaseAdmin as any).from("supported_businesses").select("name").limit(5000);
    const listed = (sheet ?? []).length ? (sheet as { name: string }[]).map((r) => r.name) : BUSINESSES_SUPPORTED;
    businessesSupported = countBusinesses(listed, (data ?? []).map((r) => r.name));
  } catch {
    console.error("Proof totals: business count unavailable");
    businessesSupported = countBusinesses(BUSINESSES_SUPPORTED, []);
  }
  return { totalTalents, businessesSupported };
}

export type SupportedBusinessRow = { name?: string; kind?: string; count?: string };

/** Rows the sheet marks "count" (anything but no), trimmed and deduped by name. Exported for tests. */
export function supportedFromSheet(rows: SupportedBusinessRow[]): { name: string; kind: string }[] {
  const seen = new Map<string, { name: string; kind: string }>();
  for (const r of rows) {
    const name = String(r.name ?? "").trim();
    if (!name || /^(n|no|false)$/i.test(String(r.count ?? "").trim())) continue;
    if (!seen.has(key(name))) seen.set(key(name), { name: name.slice(0, 200), kind: String(r.kind ?? "client").trim().slice(0, 40) || "client" });
  }
  return [...seen.values()];
}

/** Replace the stored list with the sheet's. An empty sheet leaves the stored list alone. */
export async function saveSupportedBusinesses(rows: SupportedBusinessRow[]) {
  const list = supportedFromSheet(rows);
  if (!list.length) return 0;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabaseAdmin as any;
  const now = new Date().toISOString();
  const { error } = await db.from("supported_businesses").upsert(list.map((b) => ({ ...b, updated_at: now })), { onConflict: "name" });
  if (error) throw new Error(error.message);
  await db.from("supported_businesses").delete().lt("updated_at", now);
  return list.length;
}
