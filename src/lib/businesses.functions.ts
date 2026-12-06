import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { businessIdFor, matchServices, phoneKey } from "@/lib/business-match";

// Business sign-up (techfaculty.ng/business), the third account type (Bill, 28 Nov 2026).
// No sign-in needed: one short form. Rows are de-duplicated by phone number, so the same
// business can't be signed up twice and a tasker only gets credit for a business that was
// new to us. Pre-created businesses are claimed with their claim link (?claim=<token>).

const input = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(7).max(40),
  contactName: z.string().trim().max(120).optional(),
  sector: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  needs: z.array(z.string().max(80)).max(12).default([]),
  problems: z.string().trim().max(1500).optional(),
  offers: z.string().trim().max(500).optional(),
  by: z.string().trim().max(120).optional(),
  claim: z.string().uuid().optional(),
  channels: z.array(z.enum(["whatsapp", "email", "tf_work"])).max(3).default([]),
  email: z.string().trim().email().max(160).optional(),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const registerBusiness = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // businesses is new and not in the generated types yet.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const key = phoneKey(data.phone);
    if (key.length < 10) return { ok: false as const, error: "Please enter a full WhatsApp number." };

    const fields = {
      name: data.name,
      contact_name: data.contactName || null,
      phone: data.phone,
      sector: data.sector || null,
      city: data.city || null,
      problems: data.problems || null,
      offers: data.offers || null,
      contact_channels: data.channels,
      email: data.email || null,
    };

    // A business we pre-created: the claim link fills in and claims that row.
    if (data.claim) {
      const { data: row } = await db.from("businesses").select("id, needs").eq("claim_token", data.claim).maybeSingle();
      if (row) {
        const needs = Array.from(new Set([...(row.needs ?? []), ...data.needs]));
        const { error } = await db
          .from("businesses")
          .update({ ...fields, phone_key: key, needs, claimed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq("id", row.id);
        if (error && error.code !== "23505") return { ok: false as const, error: "Could not save that. Please try again." };
        return { ok: true as const, existed: true, businessId: businessIdFor(row.id), matched: matchServices(data.sector, needs) };
      }
    }

    // Who brought them: a talent link (?by=<talent profile id>) or the free-text box.
    let referredBy: string | null = null;
    let referredText: string | null = null;
    if (data.by && UUID.test(data.by)) {
      const { data: t } = await db.from("talent_profiles").select("id").eq("id", data.by).maybeSingle();
      referredBy = t?.id ?? null;
    } else if (data.by) {
      referredText = data.by;
    }

    const { data: existing } = await db.from("businesses").select("id, needs, sector").eq("phone_key", key).maybeSingle();
    if (existing) {
      // Already known (security, 29 Nov 2026): an anonymous form must not change a business it
      // can't prove it owns, so nothing on the record is updated here. Owners update through
      // their claim link or by talking to us. They still see services matched to what they sent.
      return {
        ok: true as const,
        existed: true,
        // Not shown to an anonymous visitor: the ID would link a phone number to a record.
        businessId: null,
        matched: matchServices(data.sector ?? existing.sector, data.needs.length ? data.needs : existing.needs ?? []),
      };
    }

    const { data: inserted, error } = await db.from("businesses").insert({
      ...fields,
      phone_key: key,
      needs: data.needs,
      source: referredBy ? "tasker" : "signup",
      referred_by: referredBy,
      referred_by_text: referredText,
    }).select("id").maybeSingle();
    if (error && error.code !== "23505") {
      console.error("business sign-up failed", error.message);
      return { ok: false as const, error: "Could not save that. Please try again." };
    }
    let newId: string | null = inserted?.id ?? null;
    if (!newId) {
      const { data: again } = await db.from("businesses").select("id").eq("phone_key", key).maybeSingle();
      newId = again?.id ?? null;
    }
    return { ok: true as const, existed: false, businessId: newId ? businessIdFor(newId) : null, matched: matchServices(data.sector, data.needs) };
  });

/** Prefill for a claim link: only what we already know publicly (name, sector, city). */
export const getBusinessClaim = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: row } = await (supabaseAdmin as any)
      .from("businesses")
      .select("name, sector, city, needs, claimed_at")
      .eq("claim_token", data.token)
      .maybeSingle();
    return row ? { found: true as const, ...row } : { found: false as const };
  });
