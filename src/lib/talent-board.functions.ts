import { createServerFn } from "@tanstack/react-start";
import { buildTalentBoard, lagosDay, offsetDay, type ActiveClaim, type BoardSourceRow, type TalentBoardData } from "@/lib/talent-board";
import { entryTaskMenu, type EntryTaskRow } from "@/lib/task-bank";
import { approvedTasksThisWeek, publicStarterTask } from "@/lib/talent-trust";
import { lagosWeek } from "@/lib/talent-board";

/** Public endpoint: only the explicitly projected, contact-free DTO leaves this handler. */
export const getTalentBoard = createServerFn({ method: "GET" }).handler(async (): Promise<TalentBoardData> => {
  const today = lagosDay();
  // Cloudflare Cache API, not ephemeral module memory. A day-specific key avoids stale relative dates.
  const cache = (globalThis as typeof globalThis & { caches?: CacheStorage & { default?: Cache } }).caches?.default;
  const key = new Request(`https://techfaculty.ng/__public-cache/talent-board-v11/${today}`);
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) return await hit.json() as TalentBoardData;
    } catch { /* A cache miss/failure must not prevent the read. */ }
  }
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows: BoardSourceRow[] = [];
    // All-time approved/paid source; pagination keeps lifetime/cycle totals exact.
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabaseAdmin.from("talent_payouts")
        .select("payee, category, task, amount, payout_date, status, currency, talent_profile_id")
        .in("status", ["approved", "paid"]).eq("currency", "NGN")
        .order("payout_date", { ascending: false }).order("id").range(from, from + 499);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }
    // This table has synced_at but no updated_at. Publish only the timestamp, never source refs.
    const { data: latest, error } = await supabaseAdmin.from("talent_payouts")
      .select("synced_at").order("synced_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    // Finance's existing Task claims sync is present. Count only recent claimed/submitted work,
    // deduplicating people privately; never return claim IDs, titles, scores or identities.
    let claims: ActiveClaim[] | null = null;
    try {
      const claimRows: { talent_profile_id: string; task_id: string; task_title: string; status: string; claimed_at: string }[] = [];
      for (let from = 0; ; from += 500) {
        const { data, error: claimError } = await supabaseAdmin.from("task_claims")
          .select("talent_profile_id, task_id, task_title, status, claimed_at")
          .in("status", ["claimed", "submitted"])
          .gte("claimed_at", `${offsetDay(today, -13)}T00:00:00+01:00`)
          .lt("claimed_at", `${offsetDay(today, 1)}T00:00:00+01:00`)
          .order("claimed_at").order("id").range(from, from + 499);
        if (claimError) throw claimError;
        claimRows.push(...(data ?? []));
        if (!data || data.length < 500) break;
      }
      const taskIds = [...new Set(claimRows.map((c) => c.task_id))];
      const bank = new Map<string, { title: string; family: string }>();
      for (let i = 0; i < taskIds.length; i += 500) {
        const { data: tasks, error: taskError } = await supabaseAdmin.from("task_bank")
          .select("id, title, family").in("id", taskIds.slice(i, i + 500)).order("id").limit(500);
        if (taskError) throw taskError;
        for (const task of tasks ?? []) bank.set(task.id, task);
      }
      claims = claimRows.map((c) => ({
        talent_profile_id: c.talent_profile_id, status: c.status, claimed_at: c.claimed_at, task_id: c.task_id,
        task_title: bank.get(c.task_id)?.title || c.task_title,
        family: bank.get(c.task_id)?.family ?? "",
      }));
    } catch {
      // Unknown/unavailable is not zero. Leave the working-now line out.
      console.error("Talent board active-claim read unavailable");
    }
    // Real Finance-synced levels only. Missing profiles/levels do not manufacture a Trial badge.
    try {
      const ids = [...new Set(rows.flatMap((r) => r.talent_profile_id ? [r.talent_profile_id] : []))];
      const levels = new Map<string, string>();
      for (let i = 0; i < ids.length; i += 500) {
        const { data: profiles, error: levelError } = await supabaseAdmin.from("talent_profiles")
          .select("id, ladder_step").in("id", ids.slice(i, i + 500)).order("id").limit(500);
        if (levelError) throw levelError;
        for (const p of profiles ?? []) if (p.ladder_step) levels.set(p.id, p.ladder_step);
      }
      for (const r of rows) r.ladder_level = r.talent_profile_id ? levels.get(r.talent_profile_id) ?? null : null;
    } catch { console.error("Talent board levels unavailable"); }
    // Send only public service keys and fixed work-type buckets, not the full service catalogue.
    const { SERVICES } = await import("@/data/services");
    const result = buildTalentBoard(rows, today, latest?.synced_at ?? null, claims, SERVICES);
    // Only synced, public task instructions are exposed; no claims or contacts leave this read.
    try {
      const tasks: EntryTaskRow[] = [];
      for (let from = 0; ; from += 500) {
        const { data, error: taskError } = await supabaseAdmin.from("task_bank")
          .select("id, family, title, done_when, use_as, status, sort")
          .ilike("status", "live%").order("sort").order("id").range(from, from + 499);
        if (taskError) throw taskError;
        tasks.push(...(data ?? []));
        if (!data || data.length < 500) break;
      }
      result.starterTasks = entryTaskMenu(tasks).slice(0, 3).map(publicStarterTask);
    } catch { console.error("Talent board starter tasks unavailable"); }
    try {
      const { start, end } = lagosWeek(today);
      const approvals: { id: string; status: string; status_at: string }[] = [];
      for (let from = 0; ; from += 500) {
        const { data, error: approvalError } = await supabaseAdmin.from("task_claims")
          .select("id, status, status_at").in("status", ["approved", "paid"])
          .gte("status_at", `${start}T00:00:00+01:00`)
          .lt("status_at", `${offsetDay(end, 1)}T00:00:00+01:00`)
          .order("id").range(from, from + 499);
        if (approvalError) throw approvalError;
        approvals.push(...(data ?? []));
        if (!data || data.length < 500) break;
      }
      result.approvedThisWeek = approvedTasksThisWeek(approvals, today);
    } catch { console.error("Talent board task approval count unavailable"); }
    try {
      // A head-only count: no talent rows or contact details leave this read.
      const { count, error: countError } = await supabaseAdmin.from("talent_profiles").select("id", { count: "exact", head: true });
      if (countError) throw countError;
      result.totalTalents = count ?? null;
    } catch { console.error("Talent board talent count unavailable"); }
    if (cache) {
      try {
        await cache.put(key, new Response(JSON.stringify(result), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=1800" },
        }));
      } catch { /* Serving sanitized fresh data is safe when caching is unavailable. */ }
    }
    return result;
  } catch {
    console.error("Talent board payout read failed");
    // Optional social proof must never take down the homepage or expose provider errors.
    return buildTalentBoard([], today, null);
  }
});