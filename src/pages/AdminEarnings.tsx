import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useIsStaff } from "@/hooks/useIsStaff";
import { supabase } from "@/integrations/supabase/client";
import { isPeoplePayRow, payeeLabel } from "@/lib/talent-payouts";

type Row = {
  id: string;
  payout_date: string | null;
  task: string;
  kind: string;
  status: "pending" | "approved" | "paid";
  amount: number;
  talent_profile_id: string | null;
  payee: string | null;
  category: string | null;
  talent_profiles: { full_name: string | null; city: string | null } | null;
};
const nameOf = (r: Row) => r.talent_profiles?.full_name ?? payeeLabel(r.payee);

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const day = (iso: string | null) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : "—";
const STATUS: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  approved: { label: "Approved · pays next Friday", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  pending: { label: "In review", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
};

/** Admin Jobs > Earnings tab: everyone's talent pay from the Finance Master sync — totals, per person and the full log (Bill, 27 Nov 2026). */
export default function AdminEarnings() {
  const { isAdmin } = useIsStaff();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [status, setStatus] = useState<string>("all");

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const { data } = await supabase
        .from("talent_payouts")
        .select("id, payout_date, task, kind, status, amount, talent_profile_id, payee, category, talent_profiles(full_name, city)")
        .order("payout_date", { ascending: false, nullsFirst: true })
        .limit(2000);
      // Pay for work only: reimbursements and refunds are not earnings (also dropped at the next sync).
      setRows(((data ?? []) as unknown as Row[]).filter((r) => isPeoplePayRow(r.category, r.payee)));
    })();
  }, [isAdmin]);

  const inMonth = useMemo(
    () => (rows ?? []).filter((r) => month === "all" || (r.payout_date ?? "").startsWith(month) || (!r.payout_date && r.status !== "paid")),
    [rows, month],
  );
  const shown = inMonth.filter((r) => status === "all" || r.status === status);
  const sum = (xs: Row[]) => xs.reduce((t, r) => t + Number(r.amount), 0);
  const paid = inMonth.filter((r) => r.status === "paid");
  const approved = inMonth.filter((r) => r.status === "approved");
  const pending = inMonth.filter((r) => r.status === "pending");
  const people = useMemo(() => {
    const m = new Map<string, { name: string; city: string; linked: boolean; paid: number; approved: number; pending: number; tasks: number }>();
    for (const r of inMonth) {
      const key = r.talent_profile_id ?? `payee:${payeeLabel(r.payee).toLowerCase()}`;
      const p = m.get(key) ?? { name: nameOf(r), city: r.talent_profiles?.city ?? "", linked: Boolean(r.talent_profile_id), paid: 0, approved: 0, pending: 0, tasks: 0 };
      p[r.status] += Number(r.amount);
      if (r.kind === "task") p.tasks++;
      m.set(key, p);
    }
    return [...m.values()].sort((a, b) => b.paid + b.approved - (a.paid + a.approved));
  }, [inMonth]);
  const months = useMemo(
    () => [...new Set((rows ?? []).map((r) => (r.payout_date ?? "").slice(0, 7)).filter(Boolean))].sort().reverse(),
    [rows],
  );

  if (!isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;
  if (rows === null) return <Loader2 className="h-5 w-5 animate-spin" />;
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Everyone we pay for work (talent, reps, tutors, staff) from the Finance Master Payment requests tab, synced Wed and Fri evenings. Reimbursements, founder refunds, vendors and subscriptions are left out. Column O links a row to the person's website profile so they see it on their own Earnings page.
      </p>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 rounded-md border border-border bg-background px-2 text-sm">
                <option value="all">All months</option>
                {[...new Set([new Date().toISOString().slice(0, 7), ...months])].map((m) => (
                  <option key={m} value={m}>
                    {new Date(`${m}-15T12:00:00`).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}
                  </option>
                ))}
              </select>
              <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-md border border-border bg-background px-2 text-sm">
                <option value="all">All statuses</option>
                <option value="paid">Paid</option>
                <option value="approved">Approved (pays next Friday)</option>
                <option value="pending">In review</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ["Paid", naira(sum(paid)), `${paid.length} payouts`],
                ["Pays next Friday", naira(sum(approved)), `${approved.length} approved`],
                ["In review", naira(sum(pending)), `${pending.length} waiting`],
                ["People", String(people.filter((p) => p.paid + p.approved > 0).length), "paid or approved"],
              ].map(([label, value, note]) => (
                <div key={label} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-2xl font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{note}</p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Person</th>
                    <th className="px-4 py-3 text-right">Tasks</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Pays next Friday</th>
                    <th className="px-4 py-3 text-right">In review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {people.map((p) => (
                    <tr key={p.name + p.city}>
                      <td className="px-4 py-3">
                        <span className="font-medium">{p.name}</span>
                        {p.city && <span className="text-muted-foreground"> · {p.city}</span>}
                        {!p.linked && <span className="ml-1.5 text-xs text-muted-foreground">(no website profile linked)</span>}
                      </td>
                      <td className="px-4 py-3 text-right">{p.tasks}</td>
                      <td className="px-4 py-3 text-right font-semibold">{naira(p.paid)}</td>
                      <td className="px-4 py-3 text-right">{naira(p.approved)}</td>
                      <td className="px-4 py-3 text-right">{naira(p.pending)}</td>
                    </tr>
                  ))}
                  {people.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No payouts for this month yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h2 className="mb-2 font-semibold">Payout log</h2>
              <div className="overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Person</th>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {shown.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap px-4 py-3">{day(r.payout_date)}</td>
                        <td className="px-4 py-3">{nameOf(r)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{r.task}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={STATUS[r.status]?.className}>{STATUS[r.status]?.label ?? r.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">{naira(Number(r.amount))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
    </div>
  );
}
