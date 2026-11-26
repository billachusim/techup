// Applications digest for staff (Bill, 25 Nov 2026): instead of one email per
// talent application, pg_cron calls /api/applications-digest at about 09:00,
// 14:00 and 19:00 Lagos time. Each run covers applications since the previous
// sent digest (kept in applications_digest_sends) and sends nothing when there
// are none. It also lists new automatic matches (role_matches.source = 'auto'). Applicants still get their own "application received" email.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

// applications_digest_sends is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

type AppRow = { created_at: string; talent_profiles: { full_name: string | null } | null; talent_roles: { title: string | null } | null };

export function groupApplications(apps: AppRow[], namesPerRole = 8) {
  const byRole = new Map<string, string[]>();
  for (const a of apps) {
    const role = a.talent_roles?.title || "Unknown role";
    const list = byRole.get(role) ?? [];
    list.push(a.talent_profiles?.full_name?.trim() || "Someone");
    byRole.set(role, list);
  }
  return [...byRole.entries()]
    .map(([role, names]) => ({ role, count: names.length, names: names.slice(0, namesPerRole) }))
    .sort((a, b) => b.count - a.count);
}

export async function runApplicationsDigest(now = new Date()) {
  const { data: last } = await db
    .from("applications_digest_sends")
    .select("covered_until")
    .order("covered_until", { ascending: false })
    .limit(1)
    .maybeSingle();
  // First run: look back 8 hours.
  const since = last?.covered_until ?? new Date(now.getTime() - 8 * 3600_000).toISOString();
  const until = now.toISOString();

  const { data, error } = await supabaseAdmin
    .from("talent_applications")
    .select("created_at, talent_profiles(full_name), talent_roles(title)")
    .gt("created_at", since)
    .lte("created_at", until)
    .order("created_at", { ascending: true })
    .limit(2000);
  if (error) throw new Error(error.message);
  const apps = (data ?? []) as unknown as AppRow[];

  // Automatic matches (Bill, 26 Nov 2026): HR also sees who the matcher paired
  // with which role, since side hustle applicants now just build a profile.
  const { data: matchData, error: matchError } = await supabaseAdmin
    .from("role_matches")
    .select("created_at, talent_profiles(full_name), talent_roles(title)")
    .eq("source", "auto")
    .gt("created_at", since)
    .lte("created_at", until)
    .order("created_at", { ascending: true })
    .limit(2000);
  if (matchError) throw new Error(matchError.message);
  const matches = (matchData ?? []) as unknown as AppRow[];
  if (!apps.length && !matches.length) return { status: "nothing_new" as const, since };

  const rows = groupApplications(apps);
  const matchRows = groupApplications(matches);
  const sinceLabel = new Date(since).toLocaleString("en-GB", { timeZone: "Africa/Lagos", weekday: "short", hour: "2-digit", minute: "2-digit" });
  const { data: claim, error: claimError } = await db
    .from("applications_digest_sends")
    .insert({ covered_from: since, covered_until: until, total: apps.length })
    .select("id")
    .single();
  if (claimError || !claim) return { status: "already_sent" as const };

  try {
    await sendTemplateEmail("admin-applications-digest", "", {
      templateData: { total: apps.length, rows, matchTotal: matches.length, matchRows, since: sinceLabel },
      idempotencyKey: `applications-digest-${claim.id}`,
    });
    return { status: "sent" as const, total: apps.length, matches: matches.length };
  } catch (e) {
    await db.from("applications_digest_sends").delete().eq("id", claim.id);
    throw e;
  }
}
