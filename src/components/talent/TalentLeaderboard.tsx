import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Crown, Medal, Trophy, Users, CheckCircle2, Wallet, Flame, Target, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CHALLENGE_WINNERS, CHALLENGES_NOTE, dailyChallenge, drawPosition, lagosDate, weeklyChallenge } from "@/lib/challenges";
import { BADGES, badgesFor, filterBoard, findMe, nextMilestone, weeklyStreak, type Board } from "@/lib/leaderboard-game";
import type { ShareMoment } from "@/components/talent/ShareCards";
const ShareCards = lazy(() => import("@/components/talent/ShareCards"));
import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { talentBoardQuery } from "@/lib/talent-board.query";
import { Button } from "@/components/ui/button";
import {
  HALL_OF_FAME,
  LEADERBOARD_STATS,
  LEADERBOARD_UPDATED,
  type LeaderboardEntry,
  type Track,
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
  const { data: earnings } = useQuery(talentBoardQuery);
  const ranked = rankedLeaderboard();
  const today = lagosDate();
  const [drawDate, setDrawDate] = useState(today);
  const [drawCount, setDrawCount] = useState("");
  const [board, setBoard] = useState<Board>("month");
  const [city, setCity] = useState("");
  const [track, setTrack] = useState<Track | "">("");
  const [myName, setMyName] = useState<string | null>(null);

  const cities = useMemo(() => [...new Set(ranked.map((e) => e.city).filter(Boolean) as string[])].sort(), [ranked]);
  const tracks = useMemo(() => [...new Set(ranked.map((e) => e.track))].sort() as Track[], [ranked]);
  const monthOrder = useMemo(() => filterBoard(ranked, { board: "month" }), [ranked]);
  const shown = useMemo(() => filterBoard(ranked, { board, city, track }), [ranked, board, city, track]);
  const streakOf = (e: LeaderboardEntry) => weeklyStreak(e.activeWeeks);
  const badgesOf = (e: LeaderboardEntry) =>
    badgesFor(e, { streak: streakOf(e), monthRank: monthOrder.findIndex((m) => m.firstName === e.firstName) });

  // Signed-in talent see their own rank card.
  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase.from("talent_profiles").select("full_name").eq("user_id", auth.user.id).maybeSingle();
      setMyName(data?.full_name ?? "");
    })();
  }, []);
  const me = myName !== null ? findMe(ranked, myName) : null;
  const myMoments: ShareMoment[] = me
    ? [
        {
          id: `rank:${LEADERBOARD_UPDATED}:${me.rank}`,
          label: `You're #${me.rank} this week`,
          card: {
            kicker: "Tech Faculty Talent Leaderboard",
            big: `#${me.rank}`,
            title: me.entry.firstName,
            subtitle: `${me.entry.tasks} task${me.entry.tasks === 1 ? "" : "s"} done · ${me.entry.step}`,
            caption: `I'm #${me.rank} on the Tech Faculty Talent Leaderboard. I get paid for real tasks. Join me:`,
            fileName: "tech-faculty-rank.png",
          },
        },
        ...badgesOf(me.entry).map((b) => ({
          id: `badge:${b.id}`,
          label: `${b.label} badge`,
          card: {
            kicker: "New badge on Tech Faculty",
            big: b.emoji,
            title: b.label,
            subtitle: `${me.entry.firstName} · ${b.hint}`,
            caption: `I just earned the "${b.label}" badge on Tech Faculty. Real tasks, real pay. Join me:`,
            fileName: `tech-faculty-badge-${b.id}.png`,
          },
        })),
        ...(streakOf(me.entry) >= 2
          ? [{
              id: `streak:${streakOf(me.entry)}`,
              label: `${streakOf(me.entry)}-week streak`,
              card: {
                kicker: "Tech Faculty Talent",
                big: `🔥${streakOf(me.entry)}`,
                title: `${streakOf(me.entry)} weeks in a row`,
                subtitle: `${me.entry.firstName} keeps delivering every week`,
                caption: `${streakOf(me.entry)} weeks in a row of paid tasks on Tech Faculty. Join me:`,
                fileName: "tech-faculty-streak.png",
              },
            }]
          : []),
      ]
    : [];

  // Kept for any in-page #leaderboard anchors.
  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#leaderboard") return;
    const t = window.setTimeout(() => document.getElementById("leaderboard")?.scrollIntoView({ behavior: "smooth" }), 300);
    return () => window.clearTimeout(t);
  }, []);
  const podium = shown.slice(0, 3);
  const rest = shown.slice(3);

  return (
    <section id="leaderboard" className="scroll-mt-24 border-y border-border bg-muted/30 px-4 py-8 sm:py-12" aria-labelledby="leaderboard-heading">
      <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
        <div className="space-y-2 text-center">
          <h2 id="leaderboard-heading" className="text-2xl font-bold md:text-3xl">
            Talent <span className="text-gradient">leaderboard</span>
          </h2>
          <p className="text-muted-foreground">Real people doing real tasks and getting paid. Take a task and climb the board.</p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { icon: Wallet, label: "earned by talents for tasks so far", value: earnings ? naira(earnings.allTimeTotal) : "—" },
            { icon: Users, label: "talents earned so far", value: earnings ? String(earnings.allTimePeople) : "—" },
            { icon: CheckCircle2, label: "Tasks completed", value: String(LEADERBOARD_STATS.tasksCompleted) },
          ].map((s) => (
            <div key={s.label} className="flex h-full flex-col justify-center rounded-2xl border border-border bg-card p-3 text-center shadow-sm sm:p-4">
              <s.icon className="mx-auto mb-1 text-link" size={20} />
              <p className="text-base font-bold sm:text-2xl">{s.value}</p>
              <p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[dailyChallenge(today), weeklyChallenge(today)].map((c) => (
            <div
              key={c.id}
              className={`rounded-2xl border p-4 ${c.kind === "daily" ? "border-primary/40 bg-primary/10" : "border-amber-500/40 bg-amber-500/10"}`}
            >
              <p
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${c.kind === "daily" ? "text-link" : "text-amber-700 dark:text-amber-300"}`}
              >
                <Target size={14} /> {c.kind === "daily" ? "Today's challenge" : "This week's challenge"}
                <span className="ml-auto rounded-full bg-background/70 px-2 py-0.5 text-[10px] normal-case tracking-normal text-muted-foreground">
                  {c.focus === "engagement" ? "Engagement" : "Revenue"}
                </span>
              </p>
              <p className="mt-1 font-semibold">{c.title}</p>
              <p className="text-sm text-muted-foreground">{c.rule}</p>
              <p className="mt-2 text-sm font-semibold">Prize: {c.prize.replace(/N(\d)/g, "₦$1")}</p>
            </div>
          ))}
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">
          {CHALLENGES_NOTE}{" "}
          <Link to="/side-hustles" className="text-link hover:underline">Find tasks</Link>
        </p>
        <details className="rounded-2xl border border-border bg-background p-4 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium">How winners are picked (nobody can cheat it)</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Entries count in the order HR approves them, not when you send them, so nobody can time their way to 1st, 5th or 10th.</li>
            <li>
              Random draws use a public formula on the date: the FNV-1a hash of the date text (for example 2026-11-26), divided by
              the number of entries; the remainder plus 1 is the winning entry. It is only worked out after the day closes, so
              nobody can know it in advance.
            </li>
            <li>Only approved, real work counts. One prize per person per day. Bonuses are paid with your weekly task pay.</li>
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2 rounded-lg bg-muted/40 p-3">
            <label className="text-xs">
              Date
              <input
                type="date"
                value={drawDate}
                onChange={(ev) => setDrawDate(ev.target.value)}
                className="mt-1 block h-11 rounded-xl border border-border bg-background px-2 text-sm"
              />
            </label>
            <label className="text-xs">
              Number of entries
              <input
                type="number"
                min={1}
                inputMode="numeric"
                value={drawCount}
                onChange={(ev) => setDrawCount(ev.target.value)}
                className="mt-1 block h-11 w-28 rounded-xl border border-border bg-background px-2 text-sm"
              />
            </label>
            <p className="pb-2 text-sm">
              {Number(drawCount) > 0 ? (
                <>Winning entry: <strong>#{drawPosition(drawDate, Math.floor(Number(drawCount)))}</strong></>
              ) : (
                <span className="text-muted-foreground">Check any draw yourself</span>
              )}
            </p>
          </div>
        </details>
        {CHALLENGE_WINNERS.length > 0 && (
          <div className="rounded-2xl border border-border bg-background p-4">
            <p className="text-sm font-semibold">Recent challenge winners</p>
            <ul className="mt-2 flex flex-wrap gap-2 text-sm">
              {CHALLENGE_WINNERS.slice(0, 8).map((w) => (
                <li key={w.challengeId} className="rounded-full bg-muted px-3 py-1">
                  🎉 {w.winner} · {w.title}
                </li>
              ))}
            </ul>
          </div>
        )}

        {myName !== null && (
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4">
            {me ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">#{me.rank}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">You are #{me.rank} on the board, {me.entry.firstName}</p>
                  <p className="text-sm text-muted-foreground">
                    {me.entry.tasks} task{me.entry.tasks === 1 ? "" : "s"} done
                    {streakOf(me.entry) > 0 && ` · ${streakOf(me.entry)}-week streak`}
                    {(() => {
                      const n = nextMilestone(me.entry.tasks);
                      return n ? ` · ${n.left} more to the ${n.at}-task bonus` : " · all task milestones reached";
                    })()}
                  </p>
                </div>
                <div className="w-full">
                  <Suspense fallback={null}><ShareCards moments={myMoments} title="Your share cards" /></Suspense>
                </div>
              </div>
            ) : (
              <p className="text-sm">
                <strong>You are not on the board yet.</strong> Do your free entry task, then your first paid task, and you will show up
                here after the next weekly update.{" "}
                <Link to="/side-hustles" className="font-medium text-link hover:underline">Find a task</Link>
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-border bg-background p-1" role="tablist" aria-label="Board">
            {([
              ["month", `This month (${LEADERBOARD_STATS.month})`],
              ["all", "All time"],
            ] as [Board, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={board === id}
                onClick={() => setBoard(id)}
                className={`min-h-11 rounded-full px-3.5 py-2 text-sm ${board === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            aria-label="City"
            value={city}
            onChange={(ev) => setCity(ev.target.value)}
            className="h-11 max-w-full rounded-full border border-border bg-card px-3 text-sm"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Track"
            value={track}
            onChange={(ev) => setTrack(ev.target.value as Track | "")}
            className="h-11 max-w-full rounded-full border border-border bg-card px-3 text-sm"
          >
            <option value="">All kinds of work</option>
            {tracks.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {shown.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
            Nobody here yet. Be the first: <Link to="/side-hustles" className="text-link hover:underline">take a task</Link>.
          </p>
        )}

        <ol className="grid auto-rows-fr grid-cols-1 gap-3 min-[420px]:grid-cols-3" aria-label="Top 3 talent">
          {podium.map((t, i) => {
            const Icon = podiumIcon[i];
            const cls = ladderStyle(t.step);
            return (
              <li
                key={t.firstName}
                className={`h-full rounded-2xl border bg-card p-4 text-center shadow-sm sm:p-5 ${i === 0 ? "border-2 border-primary/50 shadow-lg sm:-translate-y-2" : "border-border"}`}
              >
                <Icon className={`mx-auto mb-2 ${i === 0 ? "text-amber-500" : "text-muted-foreground"}`} size={28} />
                <p className="text-xs font-medium text-muted-foreground">#{i + 1}</p>
                <p className="text-lg font-semibold">{t.firstName}</p>
                {t.city && <p className="text-xs text-muted-foreground">{t.city}</p>}
                <span className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{t.step}</span>
                <p className="mt-2 text-sm">
                  <strong>{board === "month" ? t.monthTasks : t.tasks}</strong> task{(board === "month" ? t.monthTasks : t.tasks) === 1 ? "" : "s"}
                  {streakOf(t) > 0 && (
                    <span className="ml-2 inline-flex items-center text-orange-600" title={`${streakOf(t)}-week streak`}>
                      <Flame size={14} />{streakOf(t)}
                    </span>
                  )}
                </p>
                <p className="mt-1 space-x-0.5 text-base" aria-label="Badges">
                  {badgesOf(t).map((b) => (
                    <span key={b.id} title={b.label}>{b.emoji}</span>
                  ))}
                </p>
              </li>
            );
          })}
        </ol>

        {rest.length > 0 && (
          <ol start={4} className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
            {rest.map((t, i) => {
              const cls = ladderStyle(t.step);
              return (
                <li key={t.firstName} className="flex flex-wrap items-center gap-2 px-3 py-3 text-sm sm:flex-nowrap sm:gap-3 sm:px-4">
                  <span className="w-6 shrink-0 text-muted-foreground">{i + 4}</span>
                  <span className="min-w-0 flex-1 font-medium">
                    {t.firstName}
                    {t.city && <span className="ml-1 font-normal text-muted-foreground">· {t.city}</span>}
                    <span className="ml-1.5" aria-label="Badges">
                      {badgesOf(t).map((b) => (
                        <span key={b.id} title={b.label}>{b.emoji}</span>
                      ))}
                    </span>
                  </span>
                  {streakOf(t) > 0 && (
                    <span className="inline-flex items-center text-orange-600" title={`${streakOf(t)}-week streak`}>
                      <Flame size={14} />{streakOf(t)}
                    </span>
                  )}
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${cls}`}>{t.step}</span>
                  <span className="w-16 shrink-0 text-right">{board === "month" ? t.monthTasks : t.tasks} task{(board === "month" ? t.monthTasks : t.tasks) === 1 ? "" : "s"}</span>
                  <span className="hidden w-16 text-right text-xs text-muted-foreground sm:inline">{shortDate(t.lastActive)}</span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-background p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><Star size={16} className="text-amber-500" /> Hall of fame</p>
            {HALL_OF_FAME.length ? (
              <ul className="mt-2 space-y-1.5 text-sm">
                {HALL_OF_FAME.map((h) => (
                  <li key={h.month}>
                    <span className="font-medium">{h.month}:</span> {h.winners.map((w, i) => `${["🥇", "🥈", "🥉"][i] ?? ""} ${w}`).join("  ")}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Each month's top 3 talents are listed here and get the Top 3 badge. Cash rewards come from task milestones: the more approved tasks, the bigger the bonus.
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-background p-4">
            <p className="text-sm font-semibold">Badges you can earn</p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
              {BADGES.map((b) => (
                <li key={b.id} className="flex items-center gap-1.5" title={b.hint}>
                  <span className="text-base">{b.emoji}</span> {b.label}
                </li>
              ))}
              <li className="flex items-center gap-1.5 text-orange-600"><Flame size={14} /> <span className="text-foreground">Weekly streak</span></li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-sm font-semibold">The Talent Ladder</p>
          <p className="mb-2 text-xs text-muted-foreground">
            Free entry task → Trial → Contractor → Pro → Expert → Specialist. Keep delivering and you move up.
          </p>
          <ul className="space-y-2">
            {LADDER.map((l) => (
              <li key={l.step} className="rounded-lg bg-muted/40 p-2.5">
                <p className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full border px-2 py-0.5 font-medium ${l.className}`}>{l.step}</span>
                  <span className="text-muted-foreground">{l.unlock}</span>
                </p>
                <p className="mt-1 text-sm font-medium">{l.pay}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Your free entry task is sent to you on Slack the same day you join. No rush: do it at your own pace. Your first paid task is paid within 48 hours of approval, then every Friday.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-sm font-semibold">Milestone rewards</p>
          <p className="mb-2 text-xs text-muted-foreground">Bonuses are paid on top of your weekly task pay.</p>
          <ul className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-5">
            {MILESTONES.map((m) => (
              <li key={m.at} className="rounded-lg bg-muted/40 p-2">
                <p className="text-xs font-medium text-link">{m.at}</p>
                <p className="text-xs text-muted-foreground">{m.reward.replace(/N(\d)/g, "₦$1")}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-center">
          <Button asChild size="lg" className="h-12 w-full sm:w-auto">
            <Link to="/side-hustles">Take a task</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default TalentLeaderboard;
