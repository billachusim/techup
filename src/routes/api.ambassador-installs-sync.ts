import { createFileRoute } from "@tanstack/react-router";

// Called by the Finance Master Apps Script (syncAmbassadorInstalls) with a Google identity token.
// Body: { rows: [{ code, app, weekStart, installs, kept, active }] } from the "Ambassador installs" tab.
const CODE = /^[A-Z0-9_-]{3,24}$/;

export const Route = createFileRoute("/api/ambassador-installs-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: { rows?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
        const rows = (Array.isArray(body.rows) ? body.rows : [])
          .map((r: Record<string, unknown>) => ({
            code: String(r.code ?? "").trim().toUpperCase(),
            app: String(r.app ?? "dear-claire").trim().toLowerCase() || "dear-claire",
            week_start: String(r.weekStart ?? "").slice(0, 10),
            installs: n(r.installs),
            kept_3_days: n(r.kept),
            active_4_of_7: n(r.active),
            updated_at: new Date().toISOString(),
          }))
          .filter((r) => CODE.test(r.code) && /^\d{4}-\d{2}-\d{2}$/.test(r.week_start));
        if (!rows.length) return Response.json({ ok: true, saved: 0 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // ambassador_installs is new and not in the generated types yet.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabaseAdmin as any).from("ambassador_installs").upsert(rows, { onConflict: "code,app,week_start" });
        if (error) {
          console.error("ambassador-installs-sync error", error.message);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
        return Response.json({ ok: true, saved: rows.length });
      },
    },
  },
});
