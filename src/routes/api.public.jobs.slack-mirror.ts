import { createFileRoute } from "@tanstack/react-router";
import { sameKey } from "@/lib/hr-api-rules";

// Every 10 minutes, called by pg_cron with the secret stored in cron_secrets ('slack-mirror').
// Copies every Slack channel (except #random), its threads, members and people, and our Slack DMs,
// into Tech Faculty Work (the app_* chat tables). No AI.
export const Route = createFileRoute("/api/public/jobs/slack-mirror")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { supabaseAdmin } =
          await import("@/integrations/supabase/client.server");
        const given = request.headers.get("x-cron-secret") ?? "";
        const { data } = await supabaseAdmin
          .from("cron_secrets")
          .select("secret")
          .eq("job", "slack-mirror")
          .maybeSingle();
        if (!data?.secret || !sameKey(given, data.secret))
          return new Response("Unauthorized", { status: 401 });

        // Bill, 4 Dec 2026: Slack is frozen as a backup after the redirect week (6-13 Dec), so the copy
        // stops by itself then: no more Slack calls. Override with SLACK_MIRROR_STOP_AT (ISO time).
        const stopAt = Date.parse(
          process.env["SLACK_MIRROR_STOP_AT"] || "2026-12-13T22:59:00Z",
        );
        if (Date.now() >= stopAt)
          return Response.json({ stopped: true, reason: "Slack is frozen as a backup" });

        const started = Date.now();
        try {
          const { runSlackMirror } = await import("@/lib/slack-mirror.server");
          const res = await runSlackMirror(supabaseAdmin as never);
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: "slack-mirror",
            trigger: "cron",
            success: res.errors.length === 0,
            items: res.added,
            report: res,
            duration_ms: Date.now() - started,
          });
          return Response.json(res);
        } catch (e) {
          const msg = (e as Error).message;
          await supabaseAdmin.from("scheduled_job_runs").insert({
            job: "slack-mirror",
            trigger: "cron",
            success: false,
            items: 0,
            report: {},
            error: msg,
            duration_ms: Date.now() - started,
          });
          return Response.json(
            { error: "Slack mirror failed" },
            { status: 500 },
          );
        }
      },
    },
  },
});
