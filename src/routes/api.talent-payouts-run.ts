import { createFileRoute } from "@tanstack/react-router";
import { sameKey } from "@/lib/hr-api-rules";

// Automated Friday talent payouts. Called only by pg_cron with the "talent-payouts-run"
// secret from cron_secrets. Body: { action: "send" | "status" | "reconcile" }.
// There is no other way to start a send: no pay button, no admin call.
export const Route = createFileRoute("/api/talent-payouts-run")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const given = request.headers.get("x-cron-secret") ?? "";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin.from("cron_secrets").select("secret").eq("job", "talent-payouts-run").maybeSingle();
        if (!given || !data?.secret || !sameKey(given, data.secret)) {
          return Response.json({ error: "Not allowed" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as { action?: string };
        const action = body.action ?? "status";
        const run = await import("@/lib/talent-payouts-run.server");
        const started = Date.now();
        try {
          const result =
            action === "send" ? await run.sendRun()
            : action === "reconcile" ? await run.reconcile()
            : await run.settleRuns();
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: `talent-payouts-${action}`, trigger: "cron", success: true, items: 0,
            report: result as never, duration_ms: Date.now() - started,
          });
          return Response.json(result);
        } catch (e) {
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: `talent-payouts-${action}`, trigger: "cron", success: false, items: 0,
            report: { error: (e as Error).message }, duration_ms: Date.now() - started,
          });
          return Response.json({ ok: false, error: (e as Error).message }, { status: 500 });
        }
      },
    },
  },
});
