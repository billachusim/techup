import { BUSINESS_NEEDS, BUSINESS_SECTORS, businessIdFor, matchServices } from "@/lib/business-match";

// Finance Master "Businesses" tab <-> website (Bill, 28 Nov 2026). HR and the WhatsApp sweep
// confirm each business on WhatsApp and type "yes" in the sheet's Verified column (never
// Bill); the CAO pays taskers from verified sign-ups. The sheet can also change Stage and Notes.

const STAGES = new Set(["signed_up", "verified", "audited", "offered", "paid", "repeat", "lost"]);

export type SheetBusinessUpdate = { id: string; stage?: string; verified?: string; notes?: string };

const CHANNEL_LABEL: Record<string, string> = { whatsapp: "WhatsApp", email: "Email", tf_work: "TF Work" };
/** "keep in touch: WhatsApp, Email (ada@x.com)" or "" when they did not say. */
export function channelText(channels: string[] | null | undefined, email?: string | null): string {
  const list = (channels ?? []).map((c) => (c === "email" && email ? `Email (${email})` : CHANNEL_LABEL[c] ?? c));
  return list.length ? `keep in touch: ${list.join(", ")}` : email ? `email ${email}` : "";
}

export async function syncBusinesses(updates: SheetBusinessUpdate[] = []) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // businesses is new and not in the generated types yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabaseAdmin as any;

  let applied = 0;
  if (updates.length) {
    const ids = updates.map((u) => u.id).filter(Boolean);
    const { data: current } = await db.from("businesses").select("id, stage, verified_at, notes").in("id", ids);
    const byId = new Map((current ?? []).map((r: { id: string }) => [r.id, r]));
    for (const u of updates) {
      const row = byId.get(u.id) as { stage: string; verified_at: string | null; notes: string | null } | undefined;
      if (!row) continue;
      const patch: Record<string, unknown> = {};
      const stage = (u.stage ?? "").trim().toLowerCase().replace(/\s+/g, "_");
      if (stage && STAGES.has(stage) && stage !== row.stage) patch.stage = stage;
      const yes = /^(y|yes|true|verified)$/i.test((u.verified ?? "").trim());
      if (yes && !row.verified_at) {
        patch.verified_at = new Date().toISOString();
        if (!patch.stage && row.stage === "signed_up") patch.stage = "verified";
      }
      const notes = (u.notes ?? "").trim();
      if (notes && notes !== (row.notes ?? "")) patch.notes = notes;
      if (Object.keys(patch).length) {
        patch.updated_at = new Date().toISOString();
        const { error } = await db.from("businesses").update(patch).eq("id", u.id);
        if (!error) applied++;
      }
    }
  }

  const { data: rows, error } = await db
    .from("businesses")
    .select("id, created_at, name, contact_name, phone, sector, city, needs, problems, offers, contact_channels, email, source, referred_by_text, claim_token, claimed_at, stage, verified_at, notes, talent_profiles(full_name)")
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) throw new Error(error.message);

  const needLabel = (n: string) => BUSINESS_NEEDS.find((x) => x.id === n)?.label ?? n;
  const sectorLabel = (s: string | null) => BUSINESS_SECTORS.find((x) => x.id === s)?.label ?? s ?? "";
  return {
    applied,
    businesses: (rows ?? []).map((r: Record<string, any>) => ({
      id: r.id,
      businessId: businessIdFor(r.id),
      createdAt: r.created_at,
      name: r.name,
      // Where they want us to keep in touch (Bill 6 Dec): shown in the sheet's Contact column so the
      // existing Apps Script needs no change; also sent on its own as keepInTouch.
      contact: [r.contact_name ?? "", channelText(r.contact_channels, r.email)].filter(Boolean).join(" · "),
      keepInTouch: channelText(r.contact_channels, r.email),
      phone: r.phone,
      sector: sectorLabel(r.sector),
      city: r.city ?? "",
      needs: (r.needs ?? []).map(needLabel).join(", "),
      problems: r.problems ?? "",
      offers: r.offers ?? "",
      source: r.source,
      broughtBy: r.talent_profiles?.full_name ?? r.referred_by_text ?? "",
      claimLink: r.claimed_at ? "claimed" : `https://techfaculty.ng/business?claim=${r.claim_token}`,
      matched: matchServices(r.sector, r.needs ?? [], 4).map((m) => `${m.name} (N${m.price.toLocaleString("en-NG")})`).join("; "),
      stage: r.stage,
      verified: r.verified_at ? "yes" : "",
      verifiedAt: r.verified_at ?? "",
      notes: r.notes ?? "",
    })),
  };
}
