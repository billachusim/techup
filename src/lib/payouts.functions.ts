import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Friday talent payouts (Bill, 4 Dec 2026): what the admin Payouts page and the talent
// "Payout account" card call. None of these can send money. Weekly file mode: the page
// shows each week as Paid, or offers the Flutterwave file and a Pay link that opens
// Flutterwave, where Bill or Miss Duby confirm the uploaded batch.

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (!(data ?? []).some((r) => r.role === "admin")) throw new Error("Admins only");
}

async function admin(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export type PayoutRow = {
  id: string;
  prId: string;
  payee: string | null;
  level: string | null;
  task: string | null;
  amount: number;
  gate: string;
  reasons: string[];
  status: string;
  failure: string | null;
  fee: number | null;
  bank: string | null;
  accountLast4: string | null;
  accountName: string | null;
  holder: string | null;
  guardianName: string | null;
  cleared: boolean;
  paidAt: string | null;
};

/** Admin: the latest runs, the chosen run's items with gate reasons, and the switches. */
export const getPayoutsOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ runId: z.string().regex(/^RUN-\d{4}-\d{2}-\d{2}(-[A-Z])?$/).optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const sb = await admin();
    const [{ data: settings }, { data: runs }] = await Promise.all([
      sb.from("payout_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("payout_runs").select("*").order("id", { ascending: false }).limit(8),
    ]);
    const runId = data.runId ?? runs?.[0]?.id ?? null;
    let items: any[] = [];
    if (runId) {
      const { data: rows } = await sb.from("payout_items").select("*").eq("run_id", runId).order("pr_id");
      items = rows ?? [];
    }
    // Account and profile for every payee (current active account, for items not yet sent).
    const tids = [...new Set(items.map((i) => i.talent_profile_id).filter(Boolean))];
    const [{ data: profiles }, { data: accounts }] = tids.length
      ? await Promise.all([
          sb.from("talent_profiles").select("id, full_name, ladder_step").in("id", tids),
          sb.from("payout_accounts").select("talent_profile_id, bank_name, account_number, account_name, holder, guardian_name, created_at").eq("active", true).in("talent_profile_id", tids),
        ])
      : [{ data: [] }, { data: [] }];
    const pBy = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    const aBy = new Map((accounts ?? []).map((a: any) => [a.talent_profile_id, a]));
    const { data: events } = runId
      ? await sb.from("payout_events").select("kind, detail, created_at").or(`run_id.eq.${runId},run_id.is.null`).order("created_at", { ascending: false }).limit(15)
      : { data: [] };
    const k = (process.env["FLW_PAYOUT_SECRET_KEY"] ?? "").trim();
    return {
      settings: settings ?? null,
      keyMode: k ? (/^FLWSECK_TEST/i.test(k) ? "test" : "live") : null,
      relay: !!(process.env["FLW_RELAY_URL"] ?? "").trim(),
      runs: runs ?? [],
      runId,
      events: events ?? [],
      items: items.map((i): PayoutRow => {
        const p: any = pBy.get(i.talent_profile_id);
        const a: any = aBy.get(i.talent_profile_id);
        const sent = ["sending", "sent", "paid", "failed"].includes(i.status) && i.account_number;
        return {
          id: i.id,
          prId: i.pr_id,
          payee: p?.full_name ?? i.payee,
          level: p?.ladder_step ?? null,
          task: i.task,
          amount: Number(i.amount),
          gate: i.gate,
          reasons: i.gate_reasons ?? [],
          status: i.status,
          failure: i.failure,
          fee: i.fee == null ? null : Number(i.fee),
          bank: sent ? i.bank_name : a?.bank_name ?? null,
          accountLast4: String((sent ? i.account_number : a?.account_number) ?? "").slice(-4) || null,
          accountName: sent ? i.account_name : a?.account_name ?? null,
          holder: a?.holder ?? null,
          guardianName: a?.guardian_name ?? null,
          cleared: i.cleared,
          paidAt: i.paid_at,
        };
      }),
    };
  });

/** Admin: the hold switch. Holding stops any send at the next check; it never sends. */
export const setPayoutHold = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ hold: z.boolean(), reason: z.string().max(300).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const sb = await admin();
    const { data: u } = await sb.auth.admin.getUserById(context.userId);
    const who = u?.user?.email ?? context.userId;
    const now = new Date().toISOString();
    await sb.from("payout_settings").update({ hold: data.hold, hold_reason: data.hold ? data.reason ?? null : null, hold_set_by: who, hold_set_at: now, updated_at: now }).eq("id", 1);
    await sb.from("payout_events").insert({ run_id: null, kind: data.hold ? "hold-on" : "hold-off", detail: { by: who, reason: data.reason ?? null } });
    return { ok: true, hold: data.hold };
  });

export const FLUTTERWAVE_TRANSFERS_URL = "https://app.flutterwave.com/dashboard/payments/transfers/list";

/**
 * Admin: the week's Flutterwave bulk-transfer file (weekly file mode, Bill 4 Dec 2026).
 * Read-only: building the file sends nothing. Claude uploads it in Flutterwave; Bill or
 * Miss Duby enter Flutterwave's PIN/code and confirm there.
 */
export const getPayoutFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ runId: z.string().regex(/^RUN-\d{4}-\d{2}-\d{2}(-[A-Z])?$/) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { buildPayoutFile } = await import("@/lib/talent-payouts-run.server");
    const f = await buildPayoutFile(data.runId);
    // Flutterwave's dashboard bulk upload (checked 4 Dec 2026): "Account Number","Bank",
    // "Amount","Narration", where Bank is the NIP code. The API bank list gives fintechs
    // other codes, which the upload rejects, so map them.
    const NIP: Record<string, string> = { "999992": "100004", "999991": "100033", "50515": "090405", "50211": "090267" };
    const header = ["Account Number", "Bank", "Amount", "Narration"];
    const rows = f.lines.map((l) => [l.accountNumber, NIP[l.bankCode] ?? l.bankCode, l.amount, l.narration]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n") + "\n";
    return { runId: f.runId, csv, count: f.lines.length, total: f.total, feesEstimate: f.feesEstimate, left: f.left };
  });

/* ---------------------------------------------------------------- talent */

let bankCache: { at: number; banks: { code: string; name: string }[] } | null = null;

/** Nigerian banks and fintechs Flutterwave can pay. */
export const listPayoutBanks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    if (bankCache && Date.now() - bankCache.at < 86_400_000) return bankCache.banks;
    const { listBanks } = await import("@/lib/flutterwave-payouts.server");
    const banks = await listBanks();
    bankCache = { at: Date.now(), banks };
    return banks;
  });

/** The signed-in talent's active payout account (last 4 digits only). */
export const getMyPayoutAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = await admin();
    const { data: me } = await sb.from("talent_profiles").select("id").eq("user_id", context.userId).maybeSingle();
    if (!me) return { hasProfile: false, account: null };
    const { data: a } = await sb.from("payout_accounts").select("bank_name, account_number, account_name, holder, guardian_name, created_at").eq("talent_profile_id", me.id).eq("active", true).maybeSingle();
    return {
      hasProfile: true,
      account: a
        ? { bankName: a.bank_name, last4: String(a.account_number).slice(-4), accountName: a.account_name, holder: a.holder, guardianName: a.guardian_name, since: a.created_at }
        : null,
    };
  });

const SaveInput = z
  .object({
    bankCode: z.string().min(2).max(20),
    bankName: z.string().min(2).max(120),
    accountNumber: z.string().regex(/^\d{10}$/, "Account number must be 10 digits"),
    holder: z.enum(["self", "guardian"]),
    guardianName: z.string().max(120).optional(),
    guardianWhatsapp: z.string().max(30).optional(),
  })
  .refine((d) => d.holder === "self" || ((d.guardianName ?? "").trim().length >= 3 && (d.guardianWhatsapp ?? "").replace(/\D/g, "").length >= 10), {
    message: "For a guardian's account, add the guardian's full name and WhatsApp number",
  });

/**
 * Talent: save (or change) where their pay goes. The bank name check runs now when it
 * can; if it can't yet, the account is saved and checked again before Friday's run.
 * A changed account starts the 7-day N5,000 cap, so the old row is kept as history.
 */
export const saveMyPayoutAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => SaveInput.parse(d))
  .handler(async ({ data, context }) => {
    const sb = await admin();
    const { data: me } = await sb.from("talent_profiles").select("id").eq("user_id", context.userId).maybeSingle();
    if (!me) throw new Error("Build your talent profile first");
    const { data: current } = await sb.from("payout_accounts").select("id, bank_code, account_number, holder, guardian_name, guardian_whatsapp").eq("talent_profile_id", me.id).eq("active", true).maybeSingle();
    const same =
      current &&
      current.bank_code === data.bankCode &&
      current.account_number === data.accountNumber &&
      current.holder === data.holder &&
      (current.guardian_name ?? "") === (data.guardianName ?? "").trim() &&
      (current.guardian_whatsapp ?? "") === (data.guardianWhatsapp ?? "").trim();
    if (same) return { ok: true, unchanged: true, accountName: null as string | null };

    // Limit changes: more than 3 new accounts in 30 days is refused outright.
    const { count } = await sb.from("payout_accounts").select("id", { count: "exact", head: true }).eq("talent_profile_id", me.id).gte("created_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
    if ((count ?? 0) >= 4) throw new Error("Too many account changes this month. Message HR on Slack to change it.");

    let accountName: string | null = null;
    try {
      const { resolveAccount } = await import("@/lib/flutterwave-payouts.server");
      accountName = await resolveAccount(data.bankCode, data.accountNumber);
    } catch {
      accountName = null; // checked again before the run
    }
    const now = new Date().toISOString();
    if (current) await sb.from("payout_accounts").update({ active: false, replaced_at: now }).eq("id", current.id);
    const { error } = await sb.from("payout_accounts").insert({
      talent_profile_id: me.id,
      holder: data.holder,
      guardian_name: data.holder === "guardian" ? data.guardianName!.trim() : null,
      guardian_whatsapp: data.holder === "guardian" ? data.guardianWhatsapp!.trim() : null,
      bank_code: data.bankCode,
      bank_name: data.bankName,
      account_number: data.accountNumber,
      account_name: accountName,
      resolved_at: accountName ? now : null,
      entered_by: context.userId,
      entered_via: "talent",
    });
    if (error) {
      if (current) await sb.from("payout_accounts").update({ active: true, replaced_at: null }).eq("id", current.id);
      throw new Error("Could not save the account. Please try again.");
    }
    return { ok: true, unchanged: false, accountName };
  });
