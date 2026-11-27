import { useEffect, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { SLACK_JOIN_URL } from "@/data/coursePrograms";

// task_claims is not in the generated types everywhere yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Step = { key: string; label: string; hint: string; done: boolean; href: string; external?: boolean };

/**
 * "Get started" checklist on the talent dashboard and profile (Bill, 28 Nov 2026):
 * profile, Slack (joined with the profile email), work area, free entry task.
 * Ticks come from real data, so it shows people what is still left to do.
 */
export default function StartChecklist() {
  const [steps, setSteps] = useState<Step[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data: p } = await db
        .from("talent_profiles")
        .select("id, email, profile_strength, slack_general_joined_at, task_family")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!p) return;
      const { count } = await db
        .from("task_claims")
        .select("id", { count: "exact", head: true })
        .eq("talent_profile_id", p.id)
        .eq("is_entry", true);
      if (cancelled) return;
      setSteps([
        {
          key: "profile",
          label: "Complete your profile",
          hint: "Skills, links and city. A fuller profile ranks higher in matches.",
          done: (p.profile_strength ?? 0) >= 80,
          href: "/talent/profile",
        },
        {
          key: "slack",
          label: "Join our Slack",
          hint: `Join with ${p.email ?? "your profile email"} so we add you automatically. Tasks come there and you submit your work there.`,
          done: !!p.slack_general_joined_at,
          href: SLACK_JOIN_URL,
          external: true,
        },
        {
          key: "family",
          label: "Pick the kind of work you do best",
          hint: "So we show you the right tasks.",
          done: !!p.task_family,
          href: "/talent/dashboard#tasks",
        },
        {
          key: "entry",
          label: "Choose your free entry task",
          hint: "No rush: do it at your own pace. Paid tasks open up after it.",
          done: (count ?? 0) > 0,
          href: "/talent/dashboard#tasks",
        },
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!steps) return null;
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section className="rounded-lg border border-border bg-card p-5" aria-label="Get started checklist">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Get started</h2>
        <span className="text-xs text-muted-foreground">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {steps.map((s) => {
          const body = (
            <span className="flex items-start gap-3 rounded-md bg-muted/40 p-3">
              {s.done ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" />
              ) : (
                <Circle size={18} className="mt-0.5 shrink-0 text-muted-foreground" />
              )}
              <span className="min-w-0">
                <span className={`block text-sm font-medium ${s.done ? "text-muted-foreground line-through" : ""}`}>{s.label}</span>
                {!s.done && <span className="block text-xs text-muted-foreground">{s.hint}</span>}
              </span>
            </span>
          );
          return (
            <li key={s.key}>
              {s.done ? (
                body
              ) : s.external ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="block hover:opacity-90">
                  {body}
                </a>
              ) : (
                <Link to={s.href} className="block hover:opacity-90">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
