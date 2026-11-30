import { createFileRoute } from "@tanstack/react-router";
import { sameKey } from "@/lib/hr-api-rules";

// Called by the talent-slack-sync pg_cron job every 2 hours (06:17-22:17 Lagos) with the
// "talent-slack-sync" secret from cron_secrets. Anyone else is refused. Each run is
// logged to scheduled_job_runs.
export const Route = createFileRoute("/api/talent-slack-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const given = request.headers.get("x-cron-secret") ?? "";
        const { supabaseAdmin } =
          await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin
          .from("cron_secrets")
          .select("secret")
          .eq("job", "talent-slack-sync")
          .maybeSingle();
        if (!given || !data?.secret || !sameKey(given, data.secret)) {
          return Response.json({ error: "Not allowed" }, { status: 401 });
        }
        const { syncTalentPool } =
          await import("@/lib/talent-slack-pool.server");
        const started = Date.now();
        try {
          // One-off new-Slack-link resend (30 Nov 2026) goes first; it ends itself once everyone has it.
          const { resendSlackNewLink } = await import("@/lib/slack-newlink-resend.server");
          const newLink = await resendSlackNewLink().catch((e) => ({ error: (e as Error).message }));
          const result = { ...(await syncTalentPool()), newLink };
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: "talent-slack-sync",
            trigger: "cron",
            success: result.failed === 0,
            items: result.added + result.reminded,
            report: result,
            duration_ms: Date.now() - started,
          });
          return Response.json({ ok: true, ...result });
        } catch (e) {
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: "talent-slack-sync",
            trigger: "cron",
            success: false,
            items: 0,
            report: { error: (e as Error).message },
            duration_ms: Date.now() - started,
          });
          return Response.json(
            { ok: false, error: (e as Error).message },
            { status: 500 },
          );
        }
      },
    },
  },
});
