import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Admin only (Bill, 30 Nov 2026): who signed up but is not in Slack yet, with a WhatsApp
// number, so the GM can send them the new Slack link on WhatsApp too. Same people as the
// one-off new-link email (src/lib/slack-newlink-resend.server.ts). Shown on screen only:
// no export, nothing written anywhere.

export type SlackPendingRow = {
  kind: "talent" | "student";
  name: string;
  whatsapp: string | null;
  email: string;
  signedUp: string;
  emailed: boolean;
};

export const listSlackPending = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await (context.supabase as any).rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Admins only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { isOffLimits } = await import("@/lib/off-limits");
    const { grantsAccess } = await import("../../supabase/functions/_shared/enrollment-access.ts");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;

    const { data: sent } = await db.from("slack_newlink_sends").select("kind, recipient_id");
    const emailed = new Set<string>((sent ?? []).map((s: { kind: string; recipient_id: string }) => `${s.kind}:${s.recipient_id}`));

    const rows: SlackPendingRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db
        .from("talent_profiles")
        .select("id, full_name, email, phone, whatsapp, availability, created_at")
        .is("slack_general_joined_at", null)
        .is("slack_user_id", null)
        .not("email", "is", null)
        .order("created_at", { ascending: false })
        .range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const t of data ?? []) {
        if (t.availability === "unavailable" || isOffLimits({ name: t.full_name })) continue;
        rows.push({ kind: "talent", name: t.full_name ?? "", whatsapp: t.whatsapp || t.phone || null, email: t.email, signedUp: String(t.created_at).slice(0, 10), emailed: emailed.has(`talent:${t.id}`) });
      }
      if ((data ?? []).length < 1000) break;
    }
    const talentEmails = new Set(rows.map((r) => r.email.trim().toLowerCase()));

    const { data: profiles, error: pe } = await db
      .from("profiles")
      .select("id, name, email, phone, faculty_id, created_at")
      .is("slack_joined_at", null)
      .not("email", "is", null)
      .not("faculty_id", "is", null)
      .limit(5000);
    if (pe) throw new Error(pe.message);
    const ids = [...new Set((profiles ?? []).map((p: { faculty_id: string }) => p.faculty_id))] as string[];
    const paid = new Set<string>();
    for (let i = 0; i < ids.length; i += 200) {
      const { data: en, error } = await db.from("enrollments").select("faculty_id, plan_name, status").in("faculty_id", ids.slice(i, i + 200));
      if (error) throw new Error(error.message);
      for (const e of en ?? []) if (e.faculty_id && grantsAccess(e)) paid.add(e.faculty_id);
    }
    for (const p of profiles ?? []) {
      if (!paid.has(p.faculty_id) || isOffLimits({ name: p.name })) continue;
      if (talentEmails.has(String(p.email).trim().toLowerCase())) continue;
      rows.push({ kind: "student", name: p.name ?? "", whatsapp: p.phone || null, email: p.email, signedUp: String(p.created_at).slice(0, 10), emailed: emailed.has(`student:${p.id}`) });
    }
    return rows;
  });
