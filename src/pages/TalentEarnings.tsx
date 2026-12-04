import { ListSkeleton } from "@/components/PageSkeletons";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import JoinSlackCard from "@/components/talent/JoinSlackCard";
import PayoutAccountCard from "@/components/talent/PayoutAccountCard";
import { talentIdFor } from "@/lib/talent";
import { Link } from "@/lib/router-compat";
import { CalendarClock, CheckCircle2, Clock3, Wallet } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { byMonth, byTask, summarise, type Payout } from "@/lib/talent-payouts";
import type { ShareMoment } from "@/components/talent/ShareCards";

const ShareCards = lazy(() => import("@/components/talent/ShareCards"));
const SocialTasks = lazy(() => import("@/components/SocialTasks"));

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const day = (iso: string | null) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—";
const monthLabel = (ym: string) => new Date(`${ym}-15T12:00:00`).toLocaleDateString("en-NG", { month: "short" });

const STATUS: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  approved: { label: "Approved · pays next Friday", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  pending: { label: "In review", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
};
const KIND: Record<string, string> = { task: "Task", bonus: "Bonus", commission: "Commission", referral: "Referral", other: "Other" };

/** /talent/earnings: what the signed-in talent earned, for which task, and its status. */
const TalentEarnings = () => {
  const [rows, setRows] = useState<Payout[] | null>(null);
  const [signedIn, setSignedIn] = useState(true);
  const [talentId, setTalentId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        setSignedIn(false);
        setRows([]);
        return;
      }
      // Personal page: always filter to this user's own talent profile. Admins can read every
      // payout (RLS), so the role must never widen this view (Bill, 27 Nov 2026).
      let { data: me } = await supabase.from("talent_profiles").select("id").eq("user_id", auth.user.id).maybeSingle();
      if (!me) {
        // A profile we made before they signed up (same email): attach it now, as the dashboard does.
        const { data: claimedId } = await supabase.rpc("claim_my_talent_profile");
        if (claimedId) me = { id: claimedId as string };
      }
      if (!me) {
        setRows([]);
        return;
      }
      setTalentId(talentIdFor(me.id));
      const { data } = await supabase
        .from("talent_payouts")
        .select("id, payout_date, task, kind, status, amount, currency")
        .eq("talent_profile_id", me.id)
        .order("payout_date", { ascending: false, nullsFirst: true });
      setRows((data ?? []) as Payout[]);
    })();
  }, []);

  const s = useMemo(() => summarise(rows ?? []), [rows]);
  const tasks = useMemo(() => byTask(rows ?? []), [rows]);
  const months = useMemo(() => byMonth(rows ?? []).slice(-6), [rows]);
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const [firstName, setFirstName] = useState("");
  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase.from("talent_profiles").select("full_name").eq("user_id", auth.user.id).maybeSingle();
      setFirstName((data?.full_name ?? "").trim().split(/\s+/)[0] ?? "");
    })();
  }, []);

  // Opt-in share cards: total earned (a fresh nudge at every new N5,000 step) and this month's recap.
  const moments = useMemo<ShareMoment[]>(() => {
    const out: ShareMoment[] = [];
    if (s.total > 0) {
      out.push({
        id: `earned:${Math.floor(s.total / 5000)}`,
        label: `${naira(s.total)} earned`,
        card: {
          kicker: "Earned on Tech Faculty",
          big: naira(s.total),
          title: firstName || "Tech Faculty talent",
          subtitle: "Paid for real tasks, every Friday",
          caption: `I've earned ${naira(s.total)} doing real tasks on Tech Faculty. You can too:`,
          fileName: "tech-faculty-earnings.png",
        },
      });
    }
    const ym = new Date().toISOString().slice(0, 7);
    const monthRows = (rows ?? []).filter((r) => r.status === "paid" && (r.payout_date ?? "").startsWith(ym));
    if (monthRows.length) {
      const monthName = new Date().toLocaleDateString("en-NG", { month: "long" });
      out.push({
        id: `month:${ym}:${monthRows.length}`,
        label: `My ${monthName} recap`,
        card: {
          kicker: `My ${monthName} on Tech Faculty`,
          big: naira(s.paidThisMonth),
          title: `${monthRows.length} paid task${monthRows.length === 1 ? "" : "s"}`,
          subtitle: firstName ? `${firstName} · learning and earning` : "Learning and earning",
          caption: `My ${monthName} on Tech Faculty: ${monthRows.length} paid tasks. Learn. Earn. Join me:`,
          fileName: "tech-faculty-month.png",
        },
      });
    }
    return out;
  }, [rows, s.total, s.paidThisMonth, firstName]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <TalentNav />
        <section className="px-4 py-6 sm:py-10">
          <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold sm:text-3xl">Earnings</h1>
                <p className={`mt-1 text-sm text-muted-foreground ${signedIn ? "" : "hidden"}`}>
                  Total earned to date <strong className="text-foreground">{naira(s.total)}</strong>
                </p>
                {talentId && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Talent ID <span className="font-mono font-medium text-foreground">{talentId}</span>: quote it when you ask about a payment.
                  </p>
                )}
              </div>
              <Link to="/talent/leaderboard" className="inline-flex min-h-11 shrink-0 items-center self-start text-sm font-medium text-link hover:underline sm:self-auto">
                See the Talent leaderboard
              </Link>
            </div>

            {signedIn && <JoinSlackCard reason="pay" />}

            {signedIn && <PayoutAccountCard />}

            {rows === null && <ListSkeleton />}

            {!signedIn && (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <p className="font-medium">Sign in to see your earnings.</p>
                <Button asChild className="mt-4"><Link to="/login?next=/talent/earnings">Sign in</Link></Button>
              </div>
            )}

            {rows && signedIn && (
              <>
                  <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { icon: CalendarClock, label: "Next payout", value: naira(s.upcoming), note: "Approved, pays next Friday" },
                    { icon: Clock3, label: "In review", value: naira(s.pending), note: "Waiting for HR to verify" },
                    { icon: CheckCircle2, label: "Paid this month", value: naira(s.paidThisMonth), note: `${s.paidThisMonthCount} payout${s.paidThisMonthCount === 1 ? "" : "s"}` },
                  ].map((c) => (
                    <div key={c.label} className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><c.icon size={14} /> {c.label}</p>
                      <p className="mt-1 text-2xl font-bold">{c.value}</p>
                      <p className="text-xs text-muted-foreground">{c.note}</p>
                    </div>
                  ))}
                </div>

                <Suspense fallback={null}><ShareCards moments={moments} title="Share your earnings (only if you want to)" /></Suspense>

                {rows.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                    <Wallet className="mx-auto mb-2 text-link" />
                    <p className="font-medium">No earnings yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">Paid tasks show here once HR verifies them. Everyone starts with a free entry task, then paid tasks.</p>
                    <Button asChild className="mt-4"><Link to="/side-hustles">Find a task</Link></Button>
                  </div>
                ) : (
                  <>
                    {months.length > 0 && (
                      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                        <p className="mb-3 text-sm font-semibold">Paid over time</p>
                        <div className="flex h-40 items-end gap-2 sm:gap-4">
                          {months.map((m) => (
                            <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                              <span className="text-[10px] text-muted-foreground sm:text-xs">{naira(m.total)}</span>
                              <div className="w-full rounded-t-md bg-primary/80" style={{ height: `${Math.max(6, (m.total / maxMonth) * 110)}px` }} />
                              <span className="text-xs text-muted-foreground">{monthLabel(m.month)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {tasks.length > 0 && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {tasks.slice(0, 6).map((t) => (
                          <div key={t.task} className="rounded-2xl border border-border bg-card p-4">
                            <p className="truncate text-sm font-medium">{t.task}</p>
                            <p className="mt-1 text-xl font-bold">{naira(t.total)}</p>
                            <p className="text-xs text-muted-foreground">Total earned</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Desktop table */}
                    <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                          <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Task</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th></tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {rows.map((r) => (
                            <tr key={r.id}>
                              <td className="px-4 py-3 whitespace-nowrap">{day(r.payout_date)}</td>
                              <td className="px-4 py-3">{r.task}</td>
                              <td className="px-4 py-3 text-muted-foreground">{KIND[r.kind] ?? r.kind}</td>
                              <td className="px-4 py-3"><Badge variant="outline" className={STATUS[r.status]?.className}>{STATUS[r.status]?.label ?? r.status}</Badge></td>
                              <td className="px-4 py-3 text-right font-semibold">{naira(Number(r.amount))}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="space-y-2 md:hidden">
                      {rows.map((r) => (
                        <div key={r.id} className="rounded-2xl border border-border bg-card p-4">
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium">{r.task}</p>
                              <p className="text-xs text-muted-foreground">{day(r.payout_date)} · {KIND[r.kind] ?? r.kind}</p>
                            </div>
                            <p className="font-semibold">{naira(Number(r.amount))}</p>
                          </div>
                          <Badge variant="outline" className={`mt-2 ${STATUS[r.status]?.className ?? ""}`}>{STATUS[r.status]?.label ?? r.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <Suspense fallback={null}><SocialTasks audience="talent" /></Suspense>
                <p className="text-xs text-muted-foreground">
                  Updated from our payment records after each Wednesday verification. Payouts go out on Fridays. A question about a payment? Message HR on WhatsApp.
                </p>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TalentEarnings;
