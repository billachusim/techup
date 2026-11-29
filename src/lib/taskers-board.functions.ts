import { createServerFn } from "@tanstack/react-start";
import { buildTaskersBoard, lagosDay, lagosWeek, offsetDay, type BoardSourceRow, type TaskersBoardData } from "@/lib/taskers-board";

/** Public endpoint: only the explicitly projected, contact-free DTO leaves this handler. */
export const getTaskersBoard = createServerFn({ method: "GET" }).handler(async (): Promise<TaskersBoardData> => {
  const today = lagosDay();
  // Cloudflare Cache API, not ephemeral module memory. A day-specific key avoids stale relative dates.
  const cache = (globalThis as typeof globalThis & { caches?: CacheStorage & { default?: Cache } }).caches?.default;
  const key = new Request(`https://techfaculty.ng/__public-cache/taskers-board-v1/${today}`);
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) return await hit.json() as TaskersBoardData;
    } catch { /* A cache miss/failure must not prevent the read. */ }
  }
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows: BoardSourceRow[] = [];
    const { end } = lagosWeek(today);
    // Read all pages so excluded rows cannot crowd out real taskers, or truncate the weekly sum.
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabaseAdmin.from("talent_payouts")
        .select("payee, category, task, amount, payout_date, status, currency")
        .in("status", ["approved", "paid"]).eq("currency", "NGN")
        .gte("payout_date", offsetDay(today, -13)).lte("payout_date", end)
        .order("payout_date", { ascending: false }).order("id").range(from, from + 499);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }
    // This table has synced_at but no updated_at. Publish only the timestamp, never source refs.
    const { data: latest, error } = await supabaseAdmin.from("talent_payouts")
      .select("synced_at").order("synced_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    const result = buildTaskersBoard(rows, today, latest?.synced_at ?? null);
    if (cache) {
      try {
        await cache.put(key, new Response(JSON.stringify(result), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=1800" },
        }));
      } catch { /* Serving sanitized fresh data is safe when caching is unavailable. */ }
    }
    return result;
  } catch {
    console.error("Taskers board payout read failed");
    // Optional social proof must never take down the homepage or expose provider errors.
    return { rows: [], weeklyTotal: 0, lastUpdated: null, today };
  }
});