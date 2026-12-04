// Server-only: automated Friday talent payouts (Bill, 4 Dec 2026).
//
//  lockRun     Finance Master Apps Script sends the week's "OK to pay" rows (R = OK,
//              Q = run, S = 1). The first call locks the run; later calls only update
//              HR/GM clearances, Fraud log flags and the sheet hold cell. Rows added
//              after the lock wait for next week.
//  sendRun     pg_cron, Fridays from 10:00 WAT every 20 min: re-check the gates; if the
//              wallet holds the payable total plus fees, send each transfer once.
//  settleRun   pg_cron hourly: read each sent transfer's result, DM the talent on
//              Slack (live only), roll anything still waiting after Friday 21:00 WAT.
//  reconcile   pg_cron daily: any Flutterwave transfer with no matching item -> alert.
//  sheetResults / ackSheetResults: Apps Script writes results back to the sheet.
//
// WEEKLY FILE MODE (Bill, 4 Dec 2026: no fixed-address server). With no
// FLW_PAYOUT_SECRET_KEY set, nothing is sent from here. The admin page builds the week's
// Flutterwave bulk-transfer file (buildPayoutFile), Claude uploads it in the Flutterwave
// dashboard, and Bill or Miss Duby enter Flutterwave's code and confirm. Items turn
// "paid" when the Finance sheet marks the rows paid (markPaidFromSheet).
// API mode (only if a key and a fixed-address relay are ever added) still needs
// payout_settings.live_enabled (Bill's go).
import {
  accountKey,
  estimateFee,
  gateRun,
  parseRunId,
  requiredBalance,
  sendWindowOpen,
  transferReference,
  type PayeeFacts,
} from "@/lib/payout-gates";
import { emailKey, phoneKey } from "@/lib/talent-payouts";
import {
  FlutterwaveError,
  createTransfer,
  getTransfer,
  listTransfers,
  payoutKey,
  resolveAccount,
  transferFee,
  walletBalance,
} from "@/lib/flutterwave-payouts.server";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

const ALERT_CHANNEL = () => process.env["PAYOUT_ALERT_CHANNEL_ID"] || "C0CN8FL4HD4"; // #ops-relay
const naira = (n: number) => `N${Math.round(n).toLocaleString("en-NG")}`;

async function logEvent(runId: string | null, kind: string, detail: Record<string, unknown> = {}) {
  const sb = await db();
  await sb.from("payout_events").insert({ run_id: runId, kind, detail });
}

async function alert(runId: string | null, text: string, detail: Record<string, unknown> = {}) {
  await logEvent(runId, "alert", { text, ...detail });
  const { postChannelMessage } = await import("@/lib/slack.server");
  await postChannelMessage(ALERT_CHANNEL(), `Payouts${runId ? ` ${runId}` : ""}: ${text}`);
}

async function settings() {
  const sb = await db();
  const { data } = await sb.from("payout_settings").select("*").eq("id", 1).maybeSingle();
  return (data ?? { hold: false, sheet_hold: false, live_enabled: false }) as {
    hold: boolean;
    hold_reason: string | null;
    sheet_hold: boolean;
    sheet_hold_note: string | null;
    live_enabled: boolean;
  };
}

/* ------------------------------------------------------------------ lock */

export type LockRow = {
  prId: string;
  sheetRow?: number;
  contact: string;
  payee?: string;
  task?: string;
  category?: string;
  amount: number | string;
  fraudOpen?: boolean;
  cleared?: boolean;
  clearedNote?: string;
};

/** Sheet rows marked paid (J = paid/confirmed) mark their queued items paid. */
export async function markPaidFromSheet(prIds: string[]) {
  const ids = [...new Set(prIds.map((p) => String(p).trim().toUpperCase()).filter((p) => /^PR-\d+$/.test(p)))];
  if (!ids.length) return [];
  const sb = await db();
  const now = new Date().toISOString();
  const { data } = await sb.from("payout_items").update({ status: "paid", paid_at: now, updated_at: now, sheet_synced_at: now }).in("pr_id", ids).eq("status", "queued").select("run_id, pr_id");
  const done = (data ?? []) as { run_id: string; pr_id: string }[];
  for (const runId of new Set(done.map((d) => d.run_id))) {
    await logEvent(runId, "paid-from-sheet", { text: `marked paid from the Finance sheet: ${done.filter((d) => d.run_id === runId).map((d) => d.pr_id).join(", ")}` });
    const { count } = await sb.from("payout_items").select("id", { count: "exact", head: true }).eq("run_id", runId).in("status", ["queued", "sending", "sent"]);
    if (!count) await sb.from("payout_runs").update({ status: "done", finished_at: now }).eq("id", runId);
  }
  return done.map((d) => d.pr_id);
}

export async function lockRun(input: { runId?: string; rows?: LockRow[]; hold?: { on: boolean; note?: string }; paidPrIds?: string[] }) {
  const sb = await db();
  const now = new Date().toISOString();
  const markedPaid = input.paidPrIds?.length ? await markPaidFromSheet(input.paidPrIds) : [];
  if (input.hold) {
    await sb.from("payout_settings").update({ sheet_hold: !!input.hold.on, sheet_hold_note: input.hold.note?.slice(0, 300) ?? null, sheet_synced_at: now, updated_at: now }).eq("id", 1);
  }
  const runId = (input.runId ?? "").trim();
  if (!runId || !input.rows) return { ok: true, run: null, markedPaid };
  const parsed = parseRunId(runId);
  if (!parsed) throw new Error(`Pay run id ${runId} is not RUN-YYYY-MM-DD`);
  const today = new Date(Date.now() + 3_600_000).toISOString().slice(0, 10); // WAT date
  const { data: existing } = await sb.from("payout_runs").select("id, status").eq("id", runId).maybeSingle();

  const rows = input.rows
    .map((r) => ({ ...r, prId: String(r.prId ?? "").trim(), amount: Number(String(r.amount).replace(/[^0-9.]/g, "")) }))
    .filter((r) => /^PR-\d+$/i.test(r.prId));

  if (existing) {
    // Locked: only clearances and Fraud flags move. New rows wait for next week.
    const { data: items } = await sb.from("payout_items").select("id, pr_id, status").eq("run_id", runId);
    const byPr = new Map<string, { id: string; status: string }>((items ?? []).map((i: any) => [i.pr_id, i]));
    const late: string[] = [];
    for (const r of rows) {
      const it = byPr.get(r.prId);
      if (!it) { late.push(r.prId); continue; }
      if (it.status !== "queued") continue;
      await sb.from("payout_items").update({ cleared: !!r.cleared, cleared_note: r.clearedNote?.slice(0, 300) ?? null, fraud_open: !!r.fraudOpen, updated_at: now }).eq("id", it.id);
    }
    return { ok: true, run: runId, locked: false, late, markedPaid };
  }
  if (parsed.payDate < today) throw new Error(`${runId} is in the past; it cannot be locked now`);

  const k = payoutKey();
  // No key = weekly file mode: real money goes out through the Flutterwave dashboard.
  const mode = k?.mode ?? "live";
  const match = await talentMatcher();
  const items = rows.map((r) => ({
    run_id: runId,
    pr_id: r.prId,
    sheet_row: r.sheetRow ?? null,
    talent_profile_id: match(r.contact),
    payee: r.payee?.slice(0, 200) ?? null,
    task: r.task?.slice(0, 300) ?? null,
    category: r.category?.slice(0, 120) ?? null,
    contact: r.contact?.slice(0, 160) ?? null,
    amount: r.amount,
    fraud_open: !!r.fraudOpen,
    cleared: !!r.cleared,
    cleared_note: r.clearedNote?.slice(0, 300) ?? null,
    reference: transferReference(r.prId, runId),
    live: mode === "live",
  }));
  const bad = items.filter((i) => !(i.amount > 0)).map((i) => i.pr_id);
  const good = items.filter((i) => i.amount > 0);
  const { error: runErr } = await sb.from("payout_runs").insert({ id: runId, pay_date: parsed.payDate, mode, status: "locked", payable_total: good.reduce((s, i) => s + i.amount, 0) });
  if (runErr) throw new Error(runErr.message);
  if (good.length) {
    const { error } = await sb.from("payout_items").insert(good);
    if (error) throw new Error(error.message);
  }
  await logEvent(runId, "locked", { items: good.length, total: good.reduce((s, i) => s + i.amount, 0), mode, skipped: bad });
  return { ok: true, run: runId, locked: true, items: good.length, skipped: bad, unmatched: good.filter((i) => !i.talent_profile_id).map((i) => i.pr_id), markedPaid };
}

async function talentMatcher() {
  const sb = await db();
  const { data: profiles } = await sb.from("talent_profiles").select("id, email, phone, whatsapp").limit(10000);
  const byEmail = new Map<string, string>();
  const byPhone = new Map<string, string>();
  for (const p of profiles ?? []) {
    const e = emailKey(p.email);
    if (e && !byEmail.has(e)) byEmail.set(e, p.id);
    for (const ph of [p.phone, p.whatsapp]) {
      const key = phoneKey(ph);
      if (key.length === 10 && !byPhone.has(key)) byPhone.set(key, p.id);
    }
  }
  return (contact: string) => {
    for (const part of String(contact ?? "").split(/[,;/\s]+/)) {
      const id = byEmail.get(emailKey(part)) ?? (phoneKey(part).length === 10 ? byPhone.get(phoneKey(part)) : undefined);
      if (id) return id;
    }
    return null;
  };
}

/* ------------------------------------------------------------------ gates */

export async function gateQueued(runId: string) {
  const sb = await db();
  const { data: items } = await sb.from("payout_items").select("*").eq("run_id", runId).eq("status", "queued");
  const list = (items ?? []) as any[];
  const tids = [...new Set(list.map((i) => i.talent_profile_id).filter(Boolean))] as string[];
  const prIds = list.map((i) => i.pr_id);

  const [{ data: profiles }, { data: accounts }, { data: paidBefore }] = await Promise.all([
    tids.length ? sb.from("talent_profiles").select("id, full_name, ladder_step").in("id", tids) : { data: [] },
    tids.length ? sb.from("payout_accounts").select("*").in("talent_profile_id", tids) : { data: [] },
    // Only live payments count as already paid (test-mode rows move no money).
    prIds.length ? sb.from("payout_items").select("pr_id").in("pr_id", prIds).eq("live", true).neq("run_id", runId).in("status", ["sending", "sent", "paid"]) : { data: [] },
  ]);
  const paidSet = new Set((paidBefore ?? []).map((r: any) => r.pr_id));

  // Unresolved active accounts: try the bank name check again (it can fail on a test key).
  for (const a of (accounts ?? []) as any[]) {
    if (a.active && !a.account_name && payoutKey()) {
      try {
        const name = await resolveAccount(a.bank_code, a.account_number);
        a.account_name = name;
        await sb.from("payout_accounts").update({ account_name: name, resolved_at: new Date().toISOString() }).eq("id", a.id);
      } catch { /* stays unresolved: the gate waits */ }
    }
  }

  const active = ((accounts ?? []) as any[]).filter((a) => a.active);
  const keys = active.map((a) => a.account_number);
  const { data: sameNumber } = keys.length ? await sb.from("payout_accounts").select("talent_profile_id, bank_code, account_number, holder, guardian_whatsapp").eq("active", true).in("account_number", keys) : { data: [] };
  const shared = new Map<string, { talentProfileId: string; holder: "self" | "guardian"; guardianWhatsapp?: string | null }[]>();
  for (const s of (sameNumber ?? []) as any[]) {
    const k = accountKey(s.bank_code, s.account_number);
    shared.set(k, [...(shared.get(k) ?? []), { talentProfileId: s.talent_profile_id, holder: s.holder, guardianWhatsapp: s.guardian_whatsapp }]);
  }
  const activeIds = active.map((a) => a.id);
  const { data: usedAccounts } = activeIds.length ? await sb.from("payout_items").select("account_id").in("account_id", activeIds).in("status", ["sent", "paid"]) : { data: [] };
  const used = new Set((usedAccounts ?? []).map((r: any) => r.account_id));
  // A talent we have paid before (any live paid row) is not a first-time payee.
  const { data: paidTalentRows } = tids.length ? await sb.from("payout_items").select("talent_profile_id").in("talent_profile_id", tids).eq("live", true).eq("status", "paid") : { data: [] };
  const paidTalents = new Set((paidTalentRows ?? []).map((r: any) => r.talent_profile_id));

  const since30 = Date.now() - 30 * 86_400_000;
  const payees = new Map<string, PayeeFacts>();
  for (const p of (profiles ?? []) as any[]) {
    const mine = ((accounts ?? []) as any[]).filter((a) => a.talent_profile_id === p.id);
    const a = mine.find((x) => x.active);
    const recent = mine.filter((x) => new Date(x.created_at).getTime() >= since30).length;
    const itemsForP = list.filter((i) => i.talent_profile_id === p.id);
    payees.set(p.id, {
      talentProfileId: p.id,
      fullName: p.full_name,
      ladderStep: p.ladder_step,
      fraudOpen: itemsForP.some((i) => i.fraud_open),
      cleared: itemsForP.length > 0 && itemsForP.every((i) => i.cleared),
      account: a
        ? {
            id: a.id,
            bankCode: a.bank_code,
            accountNumber: a.account_number,
            accountName: a.account_name,
            holder: a.holder,
            guardianName: a.guardian_name,
            guardianWhatsapp: a.guardian_whatsapp,
            activeSince: a.created_at,
            // The first account is not a change.
            changesLast30Days: Math.max(0, recent - (mine.length === recent ? 1 : 0)),
            firstTime: !used.has(a.id) && !paidTalents.has(p.id),
          }
        : null,
    });
  }

  const verdicts = gateRun(
    list.map((i) => ({ id: i.id, prId: i.pr_id, talentProfileId: i.talent_profile_id, amount: Number(i.amount), alreadyPaid: paidSet.has(i.pr_id) })),
    payees,
    shared,
  );
  const now = new Date().toISOString();
  for (const v of verdicts) {
    await sb.from("payout_items").update({ gate: v.gate, gate_reasons: v.reasons, gated_at: now, updated_at: now }).eq("id", v.id);
  }
  return { list, verdicts, payees };
}

/* ------------------------------------------------------------------ send */

export async function sendRun() {
  const sb = await db();
  const s = await settings();
  const k = payoutKey();
  const today = new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
  const { data: runs } = await sb.from("payout_runs").select("*").in("status", ["locked", "short", "held", "sending", "sent"]).lte("pay_date", today).order("id");
  const report: Record<string, unknown>[] = [];
  for (const run of (runs ?? []) as any[]) {
    if (!sendWindowOpen(run.pay_date)) continue;
    if (s.hold || s.sheet_hold) {
      if (run.status !== "held") {
        await sb.from("payout_runs").update({ status: "held", note: s.hold ? `Held on the admin page: ${s.hold_reason ?? ""}` : `Held in the sheet: ${s.sheet_hold_note ?? ""}` }).eq("id", run.id);
        await logEvent(run.id, "held", { admin: s.hold, sheet: s.sheet_hold });
      }
      report.push({ run: run.id, held: true });
      continue;
    }
    if (!k) {
      report.push({ run: run.id, error: "no payout key" });
      continue;
    }
    if (k.mode !== run.mode) {
      await alertOnce(run, "mode", `locked in ${run.mode} mode but the payout key is ${k.mode}; nothing sent.`);
      continue;
    }
    if (k.mode === "live" && !s.live_enabled) {
      await alertOnce(run, "live-off", "live key set but live payouts are not switched on yet (needs Bill's go); nothing sent.");
      continue;
    }

    const { list, verdicts } = await gateQueued(run.id);
    const ok = new Set(verdicts.filter((v) => v.gate === "ok").map((v) => v.id));
    const payable = list.filter((i) => ok.has(i.id));
    if (!payable.length) {
      await sb.from("payout_runs").update({ last_checked_at: new Date().toISOString() }).eq("id", run.id);
      report.push({ run: run.id, payable: 0 });
      continue;
    }

    // Fees on top of the full amounts: talents never pay them.
    const feeCache = new Map<number, number>();
    const lines: { item: any; fee: number }[] = [];
    for (const it of payable) {
      const amt = Number(it.amount);
      if (!feeCache.has(amt)) feeCache.set(amt, await transferFee(amt).catch(() => estimateFee(amt)));
      lines.push({ item: it, fee: feeCache.get(amt)! });
    }
    const need = requiredBalance(lines.map((l) => ({ amount: Number(l.item.amount), fee: l.fee })));
    const balance = await walletBalance();
    await sb.from("payout_runs").update({ last_balance: balance, last_checked_at: new Date().toISOString(), payable_total: need.total, fee_total: need.fees, required_balance: need.required }).eq("id", run.id);
    if (balance < need.required) {
      if (run.status !== "short") await sb.from("payout_runs").update({ status: "short" }).eq("id", run.id);
      if (!run.short_alerted_at) {
        await alert(run.id, `wallet short. Needs ${naira(need.required)} (${naira(need.total)} pay + ${naira(need.fees)} fees), has ${naira(balance)}. Holding until funded. CAO/GM please check.`);
        await sb.from("payout_runs").update({ short_alerted_at: new Date().toISOString() }).eq("id", run.id);
      }
      report.push({ run: run.id, short: true, balance, need });
      continue;
    }

    await sb.from("payout_runs").update({ status: "sending", started_at: run.started_at ?? new Date().toISOString() }).eq("id", run.id);
    await logEvent(run.id, "sending", { items: payable.length, ...need, balance });
    let sent = 0;
    let failed = 0;
    for (const { item } of lines) {
      // The hold switch wins at any moment, even mid-run.
      const now = await settings();
      if (now.hold || now.sheet_hold) {
        await logEvent(run.id, "held-mid-run", { admin: now.hold, sheet: now.sheet_hold });
        break;
      }
      const accRes = await sb.from("payout_accounts").select("*").eq("talent_profile_id", item.talent_profile_id).eq("active", true).maybeSingle();
      const acc = accRes.data;
      if (!acc) continue;
      // Claim the row: only one sender can move it from queued to sending.
      const claim = await sb
        .from("payout_items")
        .update({ status: "sending", account_id: acc.id, bank_code: acc.bank_code, bank_name: acc.bank_name, account_number: acc.account_number, account_name: acc.account_name, updated_at: new Date().toISOString() })
        .eq("id", item.id)
        .eq("status", "queued")
        .select("id");
      if (claim.error || !claim.data?.length) continue;
      try {
        const t = await createTransfer({
          bankCode: acc.bank_code,
          accountNumber: acc.account_number,
          amount: Number(item.amount),
          reference: item.reference,
          narration: `Tech Faculty pay ${item.pr_id}`,
        });
        await sb.from("payout_items").update({ status: "sent", flw_transfer_id: t.id, fee: t.fee ?? null, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", item.id);
        sent++;
      } catch (e) {
        const known = e instanceof FlutterwaveError && e.status >= 400 && e.status < 500;
        const why = known ? (e as Error).message : `unknown result (${(e as Error).message}); check Flutterwave for ${item.reference} before re-queueing`;
        await sb.from("payout_items").update({ status: "failed", failure: why.slice(0, 500), updated_at: new Date().toISOString() }).eq("id", item.id);
        failed++;
      }
    }
    await sb.from("payout_runs").update({ status: sent || failed ? "sent" : run.status }).eq("id", run.id);
    await logEvent(run.id, "sent", { sent, failed });
    if (failed) await alert(run.id, `${failed} transfer(s) failed to start; see the Payouts page. Nothing is retried automatically: CAO re-queues.`);
    report.push({ run: run.id, sent, failed });
  }
  return { ok: true, report };
}

async function alertOnce(run: any, key: string, text: string) {
  const sb = await db();
  const { data } = await sb.from("payout_events").select("id").eq("run_id", run.id).eq("kind", `alert:${key}`).limit(1);
  if (data?.length) return;
  await logEvent(run.id, `alert:${key}`, {});
  await alert(run.id, text);
}

/* ------------------------------------------------------------------ settle */

export async function settleRuns() {
  const sb = await db();
  const { data: sent } = await sb.from("payout_items").select("*").eq("status", "sent").not("flw_transfer_id", "is", null).limit(500);
  let paid = 0;
  let failed = 0;
  for (const it of (sent ?? []) as any[]) {
    try {
      const t = await getTransfer(Number(it.flw_transfer_id));
      const st = String(t.status).toUpperCase();
      if (st === "SUCCESSFUL") {
        await sb.from("payout_items").update({ status: "paid", paid_at: new Date().toISOString(), fee: t.fee ?? it.fee, updated_at: new Date().toISOString() }).eq("id", it.id).eq("status", "sent");
        paid++;
      } else if (st === "FAILED") {
        await sb.from("payout_items").update({ status: "failed", failure: `failed: ${t.complete_message || "no reason given"}`.slice(0, 500), updated_at: new Date().toISOString() }).eq("id", it.id).eq("status", "sent");
        failed++;
      }
    } catch (e) {
      console.error("payout settle", it.reference, (e as Error).message);
    }
  }
  if (failed) await alert(null, `${failed} transfer(s) came back FAILED; see the Payouts page. CAO re-queues.`);

  await slackNotes();

  // After Friday 21:00 WAT, anything still queued rolls to next week's run (API mode
  // only: in file mode items wait for the sheet to mark them paid).
  if (!payoutKey()) return { ok: true, checked: (sent ?? []).length, paid, failed };
  const { data: runs } = await sb.from("payout_runs").select("id, pay_date, status").in("status", ["locked", "short", "held", "sending", "sent"]);
  for (const run of (runs ?? []) as any[]) {
    if (Date.now() < new Date(`${run.pay_date}T20:00:00Z`).getTime()) continue;
    const { data: rolled } = await sb.from("payout_items").update({ status: "rolled", updated_at: new Date().toISOString() }).eq("run_id", run.id).eq("status", "queued").select("pr_id");
    const { count } = await sb.from("payout_items").select("id", { count: "exact", head: true }).eq("run_id", run.id).in("status", ["sending", "sent"]);
    if (!count) {
      await sb.from("payout_runs").update({ status: "done", finished_at: new Date().toISOString() }).eq("id", run.id);
      await logEvent(run.id, "done", { rolled: (rolled ?? []).map((r: any) => r.pr_id) });
    }
  }
  return { ok: true, checked: (sent ?? []).length, paid, failed };
}

async function slackNotes() {
  const sb = await db();
  const { data: items } = await sb.from("payout_items").select("id, run_id, pr_id, amount, task, bank_name, account_number, talent_profile_id").eq("status", "paid").is("slack_noted_at", null).limit(200);
  if (!items?.length) return;
  const runIds = [...new Set(items.map((i: any) => i.run_id))];
  const { data: runs } = await sb.from("payout_runs").select("id, mode").in("id", runIds);
  const modeOf = new Map<string, string>((runs ?? []).map((r: any) => [String(r.id), String(r.mode)] as [string, string]));
  const { findSlackUserByEmail, sendDirectMessage } = await import("@/lib/slack.server");
  for (const it of items as any[]) {
    const now = new Date().toISOString();
    if (modeOf.get(it.run_id) !== "live") {
      // Test money: never message real talent.
      await sb.from("payout_items").update({ slack_noted_at: now }).eq("id", it.id);
      continue;
    }
    const { data: p } = await sb.from("talent_profiles").select("full_name, email, slack_user_id").eq("id", it.talent_profile_id).maybeSingle();
    let slackId = p?.slack_user_id ?? null;
    if (!slackId && p?.email) slackId = await findSlackUserByEmail(p.email).catch(() => null);
    const first = (p?.full_name ?? "").trim().split(/\s+/)[0] || "there";
    const text =
      `Hi ${first}, your Tech Faculty pay of ${naira(Number(it.amount))} for ${String(it.task ?? "your approved work").slice(0, 120)} (${it.pr_id}) ` +
      `has been sent to your ${it.bank_name ?? "bank"} account ending ${String(it.account_number ?? "").slice(-4)}. You receive the full amount: we cover the transfer fees. Thank you for your work.`;
    if (slackId) await sendDirectMessage(slackId, text);
    await sb.from("payout_items").update({ slack_noted_at: now }).eq("id", it.id);
  }
}

/* ------------------------------------------------------------------ reconcile */

export async function reconcile() {
  const sb = await db();
  const to = new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
  const from = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  const transfers = await listTransfers(from, to);
  const refs = transfers.map((t) => t.reference);
  const { data: ours } = refs.length ? await sb.from("payout_items").select("reference, amount").in("reference", refs) : { data: [] };
  const known = new Map<string, number>((ours ?? []).map((o: any) => [String(o.reference), Number(o.amount)] as [string, number]));
  const unknown = transfers.filter((t) => !known.has(t.reference));
  const wrongAmount = transfers.filter((t) => known.has(t.reference) && Math.abs(known.get(t.reference)! - Number(t.amount)) > 0.01);
  if (unknown.length || wrongAmount.length) {
    await alert(null, `daily check found ${unknown.length} Flutterwave transfer(s) with no matching pay request and ${wrongAmount.length} with a different amount (${[...unknown, ...wrongAmount].slice(0, 10).map((t) => `${t.reference} ${naira(t.amount)}`).join(", ")}). High priority for the CAO.`);
  }
  await logEvent(null, "reconcile", { from, to, transfers: transfers.length, unknown: unknown.length, wrongAmount: wrongAmount.length });
  return { ok: true, transfers: transfers.length, unknown: unknown.map((t) => t.reference), wrongAmount: wrongAmount.map((t) => t.reference) };
}

/* ------------------------------------------------------------------ sheet write-back */

export async function sheetResults() {
  const sb = await db();
  const { data: items } = await sb
    .from("payout_items")
    .select("id, run_id, pr_id, sheet_row, status, amount, fee, failure, paid_at, flw_transfer_id, reference, payee, gate_reasons, payout_runs(mode)")
    .in("status", ["paid", "failed", "rolled"])
    .is("sheet_synced_at", null)
    .limit(500);
  const { data: runs } = await sb.from("payout_runs").select("id, mode, status, payable_total, fee_total, required_balance, last_balance, note").order("id", { ascending: false }).limit(3);
  return {
    items: ((items ?? []) as any[]).map((i) => ({
      id: i.id,
      runId: i.run_id,
      prId: i.pr_id,
      sheetRow: i.sheet_row,
      mode: i.payout_runs?.mode ?? "test",
      status: i.status,
      amount: Number(i.amount),
      fee: i.fee == null ? null : Number(i.fee),
      failure: i.failure,
      paidAt: i.paid_at,
      transferId: i.flw_transfer_id,
      reference: i.reference,
      payee: i.payee,
      bankChangesFlag: (i.gate_reasons ?? []).some((r: string) => /bank changes in 30 days/.test(r)),
    })),
    runs: runs ?? [],
  };
}

export async function ackSheetResults(ids: string[]) {
  if (!ids.length) return { ok: true, acked: 0 };
  const sb = await db();
  await sb.from("payout_items").update({ sheet_synced_at: new Date().toISOString() }).in("id", ids.slice(0, 500));
  return { ok: true, acked: ids.length };
}

/* ------------------------------------------------------------- weekly file */

export type PayoutFileLine = {
  prId: string;
  payee: string | null;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string | null;
  amount: number;
  narration: string;
  reference: string;
  nameChecked: boolean;
};

/**
 * The week's Flutterwave bulk-transfer lines: queued items that pass every gate, or whose
 * only warning is the bank name check (Flutterwave shows the bank's name on its review
 * screen before anyone confirms). Same account in one run = one line.
 */
export async function buildPayoutFile(runId: string) {
  const sb = await db();
  const { list, verdicts } = await gateQueued(runId);
  const vBy = new Map(verdicts.map((v) => [v.id, v]));
  const NAME_WAIT = "account name not checked with the bank yet";
  const ok = list.filter((i) => {
    const v = vBy.get(i.id);
    return v && (v.gate === "ok" || (v.gate === "wait" && v.reasons.every((r: string) => r === NAME_WAIT)));
  });
  const tids = [...new Set(ok.map((i) => i.talent_profile_id).filter(Boolean))];
  const { data: accounts } = tids.length ? await sb.from("payout_accounts").select("*").eq("active", true).in("talent_profile_id", tids) : { data: [] };
  const aBy = new Map(((accounts ?? []) as any[]).map((a) => [a.talent_profile_id, a]));
  const merged = new Map<string, PayoutFileLine>();
  for (const i of ok) {
    const a: any = aBy.get(i.talent_profile_id);
    if (!a) continue;
    const key = accountKey(a.bank_code, a.account_number);
    const prev = merged.get(key);
    if (prev) {
      prev.prId += `+${i.pr_id}`;
      prev.amount += Number(i.amount);
      prev.narration = `Tech Faculty pay ${prev.prId}`.slice(0, 80);
      continue;
    }
    merged.set(key, {
      prId: i.pr_id,
      payee: i.payee,
      bankName: a.bank_name,
      bankCode: a.bank_code,
      accountNumber: a.account_number,
      accountName: a.account_name,
      amount: Number(i.amount),
      narration: `Tech Faculty pay ${i.pr_id}`,
      reference: i.reference,
      nameChecked: !!a.account_name,
    });
  }
  const lines = [...merged.values()];
  const left = list.filter((i) => !ok.includes(i)).map((i) => ({ prId: i.pr_id, payee: i.payee, reasons: vBy.get(i.id)?.reasons ?? [] }));
  return { runId, lines, total: lines.reduce((t, l) => t + l.amount, 0), feesEstimate: lines.reduce((t, l) => t + estimateFee(l.amount), 0), left };
}
