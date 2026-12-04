// Server-only: upserts Finance Master payment rows into talent_payouts.
import { emailKey, isPeoplePayRow, mapKind, mapStatus, parseAmount, payeeLabel, phoneKey, type SheetPayoutRow } from "@/lib/talent-payouts";

export async function syncTalentPayouts(rows: SheetPayoutRow[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profiles } = await supabaseAdmin.from("talent_profiles").select("id, email, phone, whatsapp").limit(5000);
  const byEmail = new Map<string, string>();
  const byPhone = new Map<string, string>();
  for (const p of profiles ?? []) {
    const e = emailKey(p.email);
    if (e && !byEmail.has(e)) byEmail.set(e, p.id);
    for (const ph of [p.phone, p.whatsapp]) {
      const k = phoneKey(ph);
      if (k.length === 10 && !byPhone.has(k)) byPhone.set(k, p.id);
    }
  }

  // Someone we pay who never got a talent profile (seeded before sign-up, or staff) could not
  // see their earnings (Olisa, Dave; Bill 4 Dec 2026). Give every paid email a profile; it
  // attaches to their login by email when they open the dashboard (claim_my_talent_profile).
  const created: string[] = [];
  for (const r of rows.slice(0, 2000)) {
    if (!mapStatus(String(r.status ?? "")) || !isPeoplePayRow(r.category, r.payee)) continue;
    const e = emailKey(String(r.contact ?? "").split(/[,;/\s]+/).find((x) => x.includes("@")) ?? "");
    if (!e || !e.includes("@") || byEmail.has(e)) continue;
    const { data: made, error } = await supabaseAdmin
      .from("talent_profiles")
      .insert({ full_name: payeeLabel(r.payee).slice(0, 120), email: e } as never)
      .select("id")
      .single();
    if (error || !made) continue;
    byEmail.set(e, (made as { id: string }).id);
    created.push(e);
  }

  const upserts: Record<string, unknown>[] = [];
  const unmatched: string[] = [];
  const skipped: string[] = [];
  const removed: string[] = [];
  for (const r of rows.slice(0, 2000)) {
    const ref = String(r.ref ?? "").trim();
    const status = mapStatus(String(r.status ?? ""));
    const amount = parseAmount(r.amount);
    if (!ref || amount == null || !String(r.task ?? "").trim()) { skipped.push(ref || "(no ref)"); continue; }
    if (!status || !isPeoplePayRow(r.category, r.payee)) { if (ref) removed.push(ref); continue; }
    const contact = String(r.contact ?? "");
    const profileId = byEmail.get(emailKey(contact)) ?? byPhone.get(phoneKey(contact)) ?? null;
    if (!profileId) unmatched.push(ref);
    const date = r.date && /^\d{4}-\d{2}-\d{2}/.test(String(r.date)) ? String(r.date).slice(0, 10) : null;
    upserts.push({
      source_ref: ref.slice(0, 64),
      talent_profile_id: profileId,
      payout_date: date,
      task: String(r.task).trim().slice(0, 200),
      kind: mapKind(r.category, String(r.task)),
      status,
      amount,
      currency: "NGN",
      payee: r.payee ? String(r.payee).trim().slice(0, 160) : null,
      category: r.category ? String(r.category).trim().slice(0, 120) : null,
      synced_at: new Date().toISOString(),
    });
  }
  if (upserts.length) {
    const { error } = await supabaseAdmin.from("talent_payouts").upsert(upserts as never, { onConflict: "source_ref" });
    if (error) throw new Error(error.message);
  }
  if (removed.length) {
    // Rejected / held in the sheet: take them off the talent's page.
    await supabaseAdmin.from("talent_payouts").delete().in("source_ref", removed);
  }
  return { synced: upserts.length, unmatched, skipped, removed, created };
}
