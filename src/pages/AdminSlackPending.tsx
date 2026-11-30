import { useEffect, useState } from "react";
import { listSlackPending, type SlackPendingRow } from "@/lib/slack-pending.functions";

/** /admin/slack-pending: sign-ups not in Slack yet, for the GM's WhatsApp new-link message. */
export default function AdminSlackPending() {
  const [rows, setRows] = useState<SlackPendingRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    listSlackPending().then(setRows).catch((e: Error) => setError(e.message));
  }, []);
  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!rows) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;
  const withNumber = rows.filter((r) => r.whatsapp);
  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="text-xl font-semibold">Not in Slack yet</h1>
      <p id="slack-pending-summary" className="mt-1 text-sm text-muted-foreground">
        {rows.length} people ({rows.filter((r) => r.kind === "talent").length} talents, {rows.filter((r) => r.kind === "student").length} students), {withNumber.length} with a WhatsApp number.
      </p>
      <div className="relative mt-4 overflow-x-auto rounded-lg border border-border">
        <table id="slack-pending" className="w-full text-left text-xs">
          <thead className="bg-muted/50">
            <tr><th className="p-2">Type</th><th className="p-2">Name</th><th className="p-2">WhatsApp</th><th className="p-2">Email</th><th className="p-2">Signed up</th><th className="p-2">Emailed</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-border">
                <td className="p-2">{r.kind}</td><td className="p-2">{r.name}</td><td className="p-2">{r.whatsapp ?? ""}</td>
                <td className="p-2">{r.email}</td><td className="p-2">{r.signedUp}</td><td className="p-2">{r.emailed ? "yes" : "no"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
