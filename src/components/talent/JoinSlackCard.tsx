import { useEffect, useState } from "react";
import { Slack } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SLACK_LINK } from "@/data/coursePrograms";

type SlackState = { email: string | null; joined: boolean };

/**
 * "Join / Open Tech Faculty Work" card. It loads its own state, so it can sit on any talent page.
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

  if (!state) return null;

  // Bill, 5 Dec 2026: Tech Faculty Work is the main place, so this card always shows and stands out more than the
  // WhatsApp backup. People already on it get "Open", everyone else "Join".
  return (
    <a
      href={SLACK_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border-2 border-primary bg-primary/10 p-5 shadow-md transition-colors hover:bg-primary/15"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Slack size={24} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">{state.joined ? "Open Tech Faculty Work" : "Join Tech Faculty Work"}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {reason === "pay"
            ? "Pay updates and your chat with our Accounts team are there. You need it before you get paid."
            : "Our free team chat app. Your tasks, feedback, pay updates and chats with HR all happen there."}{" "}
          Sign in with your usual Tech Faculty account{state.email ? <> (<span className="font-medium">{state.email}</span>)</> : null}.
        </span>
      </span>
      <span className="flex min-h-11 shrink-0 items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        {state.joined ? "Open" : "Join"}
      </span>
    </a>
  );
}
