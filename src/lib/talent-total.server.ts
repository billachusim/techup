// Totals for the proof boxes (founder, 2 Dec 2026). Only numbers leave this file.
//  - Total talents: every unique email used to create a site account (profiles) or a talent
//    profile (talent_profiles), lower-cased and counted once. Slack is not counted.
//  - Businesses supported: every business we have done real work for, our own brands included,
//    each counted once: the clients below (from the Clients folders, work delivered) plus any
//    business that reaches "paid" or "repeat" in the Businesses sheet/table.

/** Businesses we have delivered work for. Add a name when a new client's first task is done. */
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
    for (const table of ["profiles", "talent_profiles"] as const) {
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
    businessesSupported = countBusinesses(BUSINESSES_SUPPORTED, (data ?? []).map((r) => r.name));
  } catch {
    console.error("Proof totals: business count unavailable");
    businessesSupported = countBusinesses(BUSINESSES_SUPPORTED, []);
  }
  return { totalTalents, businessesSupported };
}
