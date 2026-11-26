import { useEffect } from "react";
import { Crown, Medal, Trophy, Users, CheckCircle2, Wallet } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import {
  LEADERBOARD_STATS,
  LEADERBOARD_UPDATED,
  LADDER,
  MILESTONES,
  ladderStyle,
  rankedLeaderboard,
} from "@/data/talent-leaderboard";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" });

const podiumIcon = [Crown, Trophy, Medal];

/** Public Talent leaderboard: proof that talent are working and getting paid. */
const TalentLeaderboard = () => {
  const ranked = rankedLeaderboard();

  // Links from the talent menu, directory, dashboard and footer land on /careers#leaderboard.
  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#leaderboard") return;
    const t = window.setTimeout(() => document.getElementById("leaderboard")?.scrollIntoView({ behavior: "smooth" }), 300);
    return () => window.clearTimeout(t);
  }, []);
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  return (
    <section id="leaderboard" className="scroll-mt-24 border-y border-border bg-card/40 px-4 py-16" aria-labelledby="leaderboard-heading">
      <div className="container mx-auto max-w-5xl space-y-8">
        <div className="space-y-2 text-center">
          <h2 id="leaderboard-heading" className="text-2xl font-bold md:text-3xl">
            Talent <span className="text-gradient">leaderboard</span>
          </h2>
          <p className="text-muted-foreground">Real people doing real tasks and getting paid. Take a task and climb the board.</p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { icon: Wallet, label: `Paid to talent, ${LEADERBOARD_STATS.month}`, value: naira(LEADERBOARD_STATS.totalPaidNGN) },
            { icon: Users, label: "Talents paid", value: String(LEADERBOARD_STATS.talentsPaid) },
            { icon: CheckCircle2, label: "Tasks completed", value: String(LEADERBOARD_STATS.tasksCompleted) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-background p-3 text-center sm:p-4">
              <s.icon className="mx-auto mb-1 text-link" size={20} />
              <p className="text-base font-bold sm:text-2xl">{s.value}</p>
              <p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">{s.label}</p>
            </div>
          ))}
        </div>

        <ol className="grid gap-3 sm:grid-cols-3" aria-label="Top 3 talent">
          {podium.map((t, i) => {
            const Icon = podiumIcon[i];
            const cls = ladderStyle(t.step);
            return (
              <li
                key={t.firstName}
                className={`rounded-2xl border bg-background p-5 text-center ${i === 0 ? "border-2 border-primary/50 shadow-lg sm:-translate-y-2" : "border-border"}`}
              >
                <Icon className={`mx-auto mb-2 ${i === 0 ? "text-amber-500" : "text-muted-foreground"}`} size={28} />
                <p className="text-xs font-medium text-muted-foreground">#{i + 1}</p>
                <p className="text-lg font-semibold">{t.firstName}</p>
                {t.city && <p className="text-xs text-muted-foreground">{t.city}</p>}
                <span className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{t.step}</span>
                <p className="mt-2 text-sm">
                  <strong>{t.tasks}</strong> task{t.tasks === 1 ? "" : "s"}
                </p>
              </li>
            );
          })}
        </ol>

        {rest.length > 0 && (
          <ol start={4} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
            {rest.map((t, i) => {
              const cls = ladderStyle(t.step);
              return (
                <li key={t.firstName} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="w-6 text-muted-foreground">{i + 4}</span>
                  <span className="flex-1 font-medium">
                    {t.firstName}
                    {t.city && <span className="ml-1 font-normal text-muted-foreground">· {t.city}</span>}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${cls}`}>{t.step}</span>
                  <span className="w-16 text-right">{t.tasks} task{t.tasks === 1 ? "" : "s"}</span>
                  <span className="hidden w-16 text-right text-xs text-muted-foreground sm:inline">{shortDate(t.lastActive)}</span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm font-semibold">The Talent Ladder: how you progress and get paid</p>
          <p className="mb-3 text-xs text-muted-foreground">Everyone starts at Trial. Deliver well, earn and bring in sales, and you move up a step.</p>
          <ol className="grid gap-2 text-xs sm:grid-cols-5">
            {LADDER.map((l) => (
              <li key={l.step} className="space-y-1">
                <span className={`inline-block rounded-full border px-2 py-0.5 font-medium ${l.className}`}>{l.step}</span>
                <p className="text-muted-foreground">{l.rule.replace(/N(\d)/g, "₦$1")}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground">
            Ranked by revenue brought in, then tasks delivered. First names only. Updated {shortDate(LEADERBOARD_UPDATED)}.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm font-semibold">Milestone rewards</p>
          <p className="mb-2 text-xs text-muted-foreground">Bonuses are paid on top of your weekly task pay.</p>
          <ul className="grid gap-2 text-sm sm:grid-cols-5">
            {MILESTONES.map((m) => (
              <li key={m.at} className="rounded-lg bg-muted/40 p-2">
                <p className="text-xs font-medium text-link">{m.at}</p>
                <p className="text-xs text-muted-foreground">{m.reward.replace(/N(\d)/g, "₦$1")}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-center">
          <Button asChild size="lg">
            <Link to="/side-hustles">Take a task</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default TalentLeaderboard;
