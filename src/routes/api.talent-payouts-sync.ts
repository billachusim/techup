import { createFileRoute } from "@tanstack/react-router";

function sameKey(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/**
 * Google identity check: the Apps Script in the Finance Master sends
 * ScriptApp.getIdentityToken() as a Bearer token. We verify it with Google and only
 * accept it when the Google email is verified and belongs to a site admin.
 * No shared secret has to be copied anywhere.
 */
const SHEET_OWNER_EMAILS = ["billachusim@gmail.com"];

async function googleAdminAllowed(token: string) {
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`);
  if (!res.ok) return false;
  const info = (await res.json()) as { email?: string; email_verified?: string | boolean; iss?: string; exp?: string };
  const verified = info.email_verified === true || info.email_verified === "true";
  const issuerOk = info.iss === "https://accounts.google.com" || info.iss === "accounts.google.com";
  if (!info.email || !verified || !issuerOk || Number(info.exp ?? 0) * 1000 < Date.now()) return false;
  const email = info.email.toLowerCase();
  // The Finance Master's owner account (runs the sync script); not a site admin on purpose.
  if (SHEET_OWNER_EMAILS.includes(email)) return true;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: admins } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
  for (const a of admins ?? []) {
    const { data } = await supabaseAdmin.auth.admin.getUserById(a.user_id);
    if (data.user?.email?.toLowerCase() === email) return true;
  }
  return false;
}

// Called by the Google Apps Script in the Finance Master, either with a Google
// identity token (preferred) or the "talent-payouts-sync" secret from cron_secrets.
// Body: { rows: SheetPayoutRow[] }.
export const Route = createFileRoute("/api/talent-payouts-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const given = request.headers.get("x-sync-secret") ?? "";
        const bearer = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
        let allowed = false;
        if (given) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin.from("cron_secrets").select("secret").eq("job", "talent-payouts-sync").maybeSingle();
          allowed = !!data?.secret && sameKey(given, data.secret);
        } else if (bearer) {
          allowed = await googleAdminAllowed(bearer).catch(() => false);
        }
        if (!allowed) return Response.json({ error: "Not allowed" }, { status: 401 });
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
