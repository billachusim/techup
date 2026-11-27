// Shared check for sheet-to-site syncs (Apps Script in the Finance Master): the script
// sends ScriptApp.getIdentityToken() as a Bearer token; we verify it with Google and accept
// the Finance Master owner or a site admin. No shared secret is copied anywhere.
const SHEET_OWNER_EMAILS = ["billachusim@gmail.com"];

export async function googleSyncAllowed(request: Request): Promise<boolean> {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`);
    if (!res.ok) return false;
    const info = (await res.json()) as { email?: string; email_verified?: string | boolean; iss?: string; exp?: string };
    const verified = info.email_verified === true || info.email_verified === "true";
    const issuerOk = info.iss === "https://accounts.google.com" || info.iss === "accounts.google.com";
    if (!info.email || !verified || !issuerOk || Number(info.exp ?? 0) * 1000 < Date.now()) return false;
    const email = info.email.toLowerCase();
    if (SHEET_OWNER_EMAILS.includes(email)) return true;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admins } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
    for (const a of admins ?? []) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(a.user_id);
      if (data.user?.email?.toLowerCase() === email) return true;
    }
    return false;
  } catch {
    return false;
  }
}
