import { createFileRoute } from "@tanstack/react-router";

function sameKey(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// Called by the Google Apps Script in the Finance Master with the
// "talent-payouts-sync" secret from cron_secrets. Body: { rows: SheetPayoutRow[] }.
export const Route = createFileRoute("/api/talent-payouts-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const given = request.headers.get("x-sync-secret") ?? "";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin.from("cron_secrets").select("secret").eq("job", "talent-payouts-sync").maybeSingle();
        if (!given || !data?.secret || !sameKey(given, data.secret)) {
          return Response.json({ error: "Not allowed" }, { status: 401 });
        }
        let body: { rows?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        if (!Array.isArray(body.rows)) return Response.json({ error: "rows must be an array" }, { status: 400 });
        const { syncTalentPayouts } = await import("@/lib/talent-payouts.server");
        try {
          return Response.json(await syncTalentPayouts(body.rows as never));
        } catch (e) {
          console.error("talent-payouts-sync error", (e as Error).message);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
      },
    },
  },
});
