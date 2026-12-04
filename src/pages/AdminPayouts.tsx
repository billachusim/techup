import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, PauseCircle, PlayCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNav from "@/components/admin/AdminNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/router-compat";
import { useIsStaff } from "@/hooks/useIsStaff";
import { getPayoutsOverview, setPayoutHold } from "@/lib/payouts.functions";

type Run = {
  id: string;
  mode: string;
  status: string;
  required_balance: number | string | null;
  last_balance: number | string | null;
  last_checked_at: string | null;
};
type Settings = {
  hold: boolean;
  hold_reason: string | null;
  hold_set_by: string | null;
  hold_set_at: string | null;
  sheet_hold: boolean;
  sheet_hold_note: string | null;
  live_enabled: boolean;
};
type PayoutEvent = { kind: string; detail: { text?: string } | null; created_at: string };
type Raw = Awaited<ReturnType<typeof getPayoutsOverview>>;
type Item = Raw["items"][number];
type Overview = Omit<Raw, "runs" | "settings" | "events"> & { runs: Run[]; settings: Settings | null; events: PayoutEvent[] };

const naira = (n: number | null | undefined) => (n == null ? "—" : `₦${Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`);
const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

const GATE: Record<string, { label: string; className: string }> = {
  ok: { label: "Ready", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  wait: { label: "Waiting", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  check: { label: "HR/GM check", className: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40" },
  blocked: { label: "Blocked", className: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40" },
};
const STATUS: Record<string, string> = {
  queued: "Due", sending: "Sending", sent: "Sent, confirming", paid: "Paid", failed: "Failed", rolled: "Rolled to next week", cancelled: "Cancelled",
};
const RUN_STATUS: Record<string, string> = {
  locked: "Locked, waiting for Friday 10:00", short: "Wallet short: holding", held: "On hold", sending: "Sending", sent: "Sent, confirming", done: "Done", cancelled: "Cancelled",
};

/**
 * Admin > Payouts (Bill, 4 Dec 2026). Read-only list of everyone due in the locked
 * Friday run, with each gate warning. There is deliberately no pay button: the run
 * pays itself once the Flutterwave wallet covers it. The only control is Hold.
 */
export default function AdminPayouts() {
  const { loading, isAdmin } = useIsStaff();
  const fetchOverview = useServerFn(getPayoutsOverview);
  const holdFn = useServerFn(setPayoutHold);
  const [data, setData] = useState<Overview | null>(null);
  const [runId, setRunId] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");

  const load = useCallback(async (id?: string) => {
    try {
      setData((await fetchOverview({ data: { runId: id } })) as unknown as Overview);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [fetchOverview]);

  useEffect(() => {
    if (isAdmin) void load(runId);
  }, [isAdmin, runId, load]);

  const run = data?.runs.find((r) => r.id === data.runId) ?? null;
  const s = data?.settings;
  const held = !!(s?.hold || s?.sheet_hold);
  const sums = useMemo(() => {
    const items = data?.items ?? [];
    const by = (f: (i: Item) => boolean) => items.filter(f).reduce((t, i) => t + i.amount, 0);
    return {
      due: by((i) => i.status === "queued"),
      ready: by((i) => i.status === "queued" && i.gate === "ok"),
      paid: by((i) => i.status === "paid"),
      waiting: items.filter((i) => i.status === "queued" && i.gate !== "ok").length,
    };
  }, [data]);

  const toggleHold = async () => {
    if (!s) return;
    const next = !s.hold;
    if (next && !reason.trim()) {
      toast.error("Add a short reason for the hold");
      return;
    }
    setBusy(true);
    try {
      await holdFn({ data: { hold: next, reason: reason.trim() || undefined } });
      toast.success(next ? "Payouts on hold" : "Hold lifted: the Friday run continues on its own");
      setReason("");
      await load(runId);
    } catch (e) {
      toast.error((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-4 pt-28 pb-16 max-w-5xl space-y-6">
        <AdminNav />
        <div>
          <h1 className="text-2xl font-bold">Payouts</h1>
          <p className="text-sm text-muted-foreground">
            Everyone in the locked Friday run. From 10:00 WAT the run pays itself through Flutterwave once the wallet holds the
            total plus fees; talents always get the full amount. There is no pay button. Use Hold to stop it.
          </p>
        </div>

        {loading || (isAdmin && !data) ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : !isAdmin ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">This page is for Tech Faculty admins.</p>
            <Link to="/login?next=/admin/payouts"><Button>Sign in</Button></Link>
          </div>
        ) : data ? (
          <>
            <Card className={held ? "border-amber-500/60" : undefined}>
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="outline">{data.keyMode === "live" ? "Live key" : data.keyMode === "test" ? "Test mode" : "No payout key yet"}</Badge>
                  <Badge variant="outline">{s?.live_enabled ? "Live payouts switched on" : "Live payouts off (needs Bill's go)"}</Badge>
                  <Badge variant="outline">{data.relay ? "Fixed-address relay on" : "Relay not set"}</Badge>
                  {held && <Badge className="bg-amber-500 text-white">On hold</Badge>}
                </div>
                {s?.sheet_hold && <p className="text-sm">Held from the Finance sheet: {s.sheet_hold_note || "no note"}</p>}
                {s?.hold && <p className="text-sm">Held here by {s.hold_set_by} {when(s.hold_set_at)}: {s.hold_reason}</p>}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {!s?.hold && (
                    <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for holding (required)" className="sm:max-w-sm" maxLength={300} />
                  )}
                  <Button variant={s?.hold ? "default" : "outline"} disabled={busy} onClick={toggleHold}>
                    {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : s?.hold ? <PlayCircle className="mr-2 h-4 w-4" /> : <PauseCircle className="mr-2 h-4 w-4" />}
                    {s?.hold ? "Lift hold" : "Hold payouts"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {data.runs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {data.runs.map((r) => (
                  <Button key={r.id} size="sm" variant={r.id === data.runId ? "default" : "outline"} onClick={() => setRunId(r.id)}>
                    {r.id}{r.mode === "test" ? " (test)" : ""}
                  </Button>
                ))}
              </div>
            )}

            {!run ? (
              <p className="text-sm text-muted-foreground">No run locked yet. The Finance sheet locks the week's "OK to pay" list after the Thursday pay review.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Run status" value={RUN_STATUS[run.status] ?? run.status} />
                  <Stat label="Ready to pay now" value={naira(sums.ready)} />
                  <Stat label="Wallet needed (pay + fees)" value={naira(Number(run.required_balance) || null)} sub={run.last_balance != null ? `Wallet ${naira(Number(run.last_balance))} at ${when(run.last_checked_at)}` : undefined} />
                  <Stat label="Paid" value={naira(sums.paid)} sub={sums.waiting ? `${sums.waiting} row(s) waiting` : undefined} />
                </div>

                <div className="space-y-2">
                  {data.items.length === 0 && <p className="text-sm text-muted-foreground">No rows in this run.</p>}
                  {data.items.map((i) => {
                    const g = GATE[i.gate] ?? GATE.wait;
                    return (
                      <Card key={i.id}>
                        <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <p className="font-semibold">
                              {i.payee || "Unknown payee"} <span className="font-normal text-muted-foreground">· {i.prId}{i.level ? ` · ${i.level}` : ""}</span>
                            </p>
                            <p className="text-sm text-muted-foreground break-words">{i.task}</p>
                            <p className="text-xs text-muted-foreground">
                              {i.bank ? `${i.bank} ••••${i.accountLast4 ?? ""}` : "No payout account yet"}
                              {i.accountName ? ` · account name: ${i.accountName}` : i.bank ? " · name not checked yet" : ""}
                              {i.holder === "guardian" ? ` · guardian: ${i.guardianName ?? "?"}` : ""}
                            </p>
                            {i.reasons.length > 0 && (
                              <ul className="text-xs text-amber-700 dark:text-amber-300 list-disc pl-4">
                                {i.reasons.map((r) => <li key={r}>{r}</li>)}
                              </ul>
                            )}
                            {i.failure && <p className="text-xs text-red-700 dark:text-red-300">{i.failure}</p>}
                            {i.cleared && <p className="text-xs text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Cleared by HR/GM in the sheet</p>}
                          </div>
                          <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-end">
                            <span className="text-lg font-semibold">{naira(i.amount)}</span>
                            <Badge variant="outline">{STATUS[i.status] ?? i.status}</Badge>
                            {i.status === "queued" && <Badge variant="outline" className={g.className}>{g.label}</Badge>}
                            {i.fee != null && <span className="text-xs text-muted-foreground">fee {naira(i.fee)} (ours)</span>}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}

            {data.events.length > 0 && (
              <div className="space-y-1">
                <h2 className="text-sm font-semibold">Recent activity</h2>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {data.events.map((e, n) => (
                    <li key={n}>
                      {when(e.created_at)} · {e.kind}
                      {typeof e.detail?.text === "string" ? `: ${e.detail.text}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-base font-semibold break-words">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
