// Total talents (founder, 2 Dec 2026): everyone who has joined as a talent, from every place
// people sign up, counted once. Sources: talent accounts on the site and members of our Slack
// workspace. People are matched by email (lower-cased); a record with no email counts on its own.
// Only a number leaves this file: no names or contacts are returned.
import { slackGet } from "@/lib/slack.server";

type SlackMember = { id: string; deleted?: boolean; is_bot?: boolean; is_app_user?: boolean; profile?: { email?: string } };

/** Distinct people across the given sources. Exported for tests. */
export function countDistinctTalents(sources: { key: string; email?: string | null }[][]): number {
  const seen = new Set<string>();
  for (const source of sources) {
    for (const person of source) {
      const email = (person.email ?? "").trim().toLowerCase();
      seen.add(email.includes("@") ? `email:${email}` : `id:${person.key}`);
    }
  }
  return seen.size;
}

async function slackMembers(): Promise<{ key: string; email: string | null }[]> {
  const out: { key: string; email: string | null }[] = [];
  let cursor = "";
  for (let page = 0; page < 50; page++) {
    const res = (await slackGet("users.list", { limit: "200", ...(cursor ? { cursor } : {}) })) as unknown as {
      ok: boolean; error?: string; members?: SlackMember[]; response_metadata?: { next_cursor?: string };
    };
    if (!res.ok) throw new Error(`Slack users.list: ${res.error ?? "failed"}`);
    for (const m of res.members ?? []) {
      if (m.deleted || m.is_bot || m.is_app_user || m.id === "USLACKBOT") continue;
      out.push({ key: `slack:${m.id}`, email: m.profile?.email ?? null });
    }
    cursor = res.response_metadata?.next_cursor ?? "";
    if (!cursor) break;
  }
  return out;
}

export async function totalTalents(): Promise<number | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const profiles: { key: string; email: string | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin.from("talent_profiles").select("id, email").order("id").range(from, from + 999);
    if (error) throw error;
    profiles.push(...(data ?? []).map((r) => ({ key: `profile:${r.id}`, email: r.email })));
    if (!data || data.length < 1000) break;
  }
  let slack: { key: string; email: string | null }[] = [];
  try {
    slack = await slackMembers();
  } catch {
    console.error("Talent total: Slack members unavailable, counting site accounts only");
  }
  return countDistinctTalents([profiles, slack]);
}
