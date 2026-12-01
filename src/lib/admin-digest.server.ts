// ONE morning email for Bill (27 Nov 2026): what is waiting in /admin, new talent
// applications and matches, and every staff notification held since yesterday
// (hiring briefs, intro requests, paid orders). pg_cron calls /api/admin-digest at
// 06:00 UTC (07:00 Lagos). The day is claimed in admin_digest_sends before sending,
// so extra calls never send a second email.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { needsYouTodayRows, withWhatsAppWaiting, type NeedsYouTodayCounts } from "@/lib/needs-you-today";
import { claimApplicationsWindow, collectApplications, releaseApplicationsWindow } from "@/lib/applications-digest.server";

// admin_email_queue is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export async function runAdminDigest() {
  const { data, error } = await supabaseAdmin.rpc("needs_you_today_counts");
  if (error) throw new Error(error.message);
  const counts = await withWhatsAppWaiting(data as unknown as NeedsYouTodayCounts, () => supabaseAdmin.rpc("whatsapp_chats_waiting"));
  const rows = needsYouTodayRows(counts);
  const total = rows.reduce((n, r) => n + r.count, 0);

  const { data: queued } = await db
    .from("admin_email_queue")
    .select("id, template, subject, body_text, created_at")
    .is("digest_day", null)
    .order("created_at", { ascending: true })
    .limit(300);
  const held = (queued ?? []) as { id: string; template: string; subject: string; body_text: string; created_at: string }[];
  const apps = await collectApplications();

  if (total === 0 && !held.length && !apps.total && !apps.matchTotal) return { status: "nothing_waiting" as const };

  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  const { error: claimed } = await supabaseAdmin.from("admin_digest_sends").insert({ sent_on: day, counts: (data ?? {}) as NonNullable<typeof data> });
  if (claimed) return { status: "already_sent" as const, day };
  const appsClaim = apps.total || apps.matchTotal ? await claimApplicationsWindow(apps.since, apps.until, apps.total) : null;

  try {
    await sendTemplateEmail("admin-morning-digest", "", {
      templateData: {
        rows,
        apps: appsClaim ? { total: apps.total, rows: apps.rows, matchTotal: apps.matchTotal, matchRows: apps.matchRows, since: apps.sinceLabel } : null,
        held: held.map((h) => ({ subject: h.subject, body: h.body_text, at: h.created_at })),
      },
      idempotencyKey: `admin-morning-digest-${day}`,
    });
    if (held.length) await db.from("admin_email_queue").update({ digest_day: day }).in("id", held.map((h) => h.id));
    return { status: "sent" as const, day, total, held: held.length, applications: apps.total };
  } catch (e) {
    // Free the day (and the applications window) so a later call can retry.
    await supabaseAdmin.from("admin_digest_sends").delete().eq("sent_on", day);
    if (appsClaim) await releaseApplicationsWindow(appsClaim);
    throw e;
  }
}
