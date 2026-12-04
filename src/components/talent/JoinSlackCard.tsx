import { useEffect, useState } from "react";
import { Slack } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SLACK_LINK } from "@/data/coursePrograms";

type SlackState = { email: string | null; joined: boolean };

/**
 * "Join Tech Faculty Work" card for talent who are not in the Slack #general channel yet
 * (Bill, 27 Nov 2026: about 400 sign-ups were waiting). Hidden once the sync marks them
 * as joined. It loads its own state, so it can sit on any talent page.
 * Slack is where tasks are submitted and where pay is arranged, but nobody waits for it:
 * the free entry task also comes on WhatsApp and email.
 */
export default function JoinSlackCard({ reason = "tasks" }: { reason?: "tasks" | "pay" }) {
  const [state, setState] = useState<SlackState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase
        .from("talent_profiles")
        .select("email, slack_general_joined_at")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!cancelled && data) setState({ email: data.email, joined: !!data.slack_general_joined_at });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state || state.joined) return null;

  return (
    <a
      href={SLACK_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-4 shadow-sm transition-colors hover:bg-primary/10"
    >
      <Slack size={20} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Join Tech Faculty Work</span>
        <span className="block text-xs text-muted-foreground">
          {reason === "pay"
            ? "You need to be on Tech Faculty Work before you get paid, and it's where you submit your work."
            : "Tech Faculty Work is our free team chat app, like WhatsApp for teams. Your free entry task and paid tasks come there, and it's where you submit your work."}{" "}
          Join with {state.email ? <span className="font-medium">{state.email}</span> : "the email on your profile"} so we can add you automatically.
        </span>
      </span>
      <span className="flex min-h-11 shrink-0 items-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Join</span>
    </a>
  );
}
