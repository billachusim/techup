import { createFileRoute } from "@tanstack/react-router";

function sameKey(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// Called by pg_cron with the "applications-digest" secret from cron_secrets. Anyone else is refused.
export const Route = createFileRoute("/api/applications-digest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const given = request.headers.get("x-cron-secret") ?? "";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin.from("cron_secrets").select("secret").eq("job", "applications-digest").maybeSingle();
        if (!given || !data?.secret || !sameKey(given, data.secret)) {
          return Response.json({ error: "Not allowed" }, { status: 401 });
        }
        const { runApplicationsDigest } = await import("@/lib/applications-digest.server");
        try {
          return Response.json(await runApplicationsDigest());
        } catch (e) {
          console.error("applications-digest error", (e as Error).message);
          return Response.json({ error: "Could not send the digest" }, { status: 500 });
        }
      },
    },
  },
});
