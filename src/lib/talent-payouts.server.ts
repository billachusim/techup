// Server-only: upserts Finance Master payment rows into talent_payouts.
import { emailKey, isPeoplePayRow, mapKind, mapStatus, parseAmount, phoneKey, type SheetPayoutRow } from "@/lib/talent-payouts";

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
  return { synced: upserts.length, unmatched, skipped, removed };
}
