import { useEffect, useState } from "react";
import { getServicesDemand, type ServiceDemandRow } from "@/lib/services-demand.functions";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** /admin/services-demand: orders and enquiries per service, to see what brings businesses. */
export default function AdminServicesDemand() {
  const [rows, setRows] = useState<ServiceDemandRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getServicesDemand().then(setRows).catch((e: Error) => setError(e.message));
  }, []);
  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!rows) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;
  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 className="text-xl font-semibold">Services demand</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Website orders and custom requests per service, most paid first. WhatsApp-only orders are in the client folders, not here.
      </p>
      <div className="relative mt-4 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-2">Service</th><th className="p-2 text-right">30 days</th><th className="p-2 text-right">90 days</th>
              <th className="p-2 text-right">All</th><th className="p-2 text-right">Paid</th><th className="p-2 text-right">Paid ₦</th><th className="p-2">Last</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.service} className="border-t border-border">
                <td className="p-2">{r.slug ? <a className="text-link hover:underline" href={`/services/${r.slug}`}>{r.service}</a> : r.service}</td>
                <td className="p-2 text-right">{r.orders30}</td><td className="p-2 text-right">{r.orders90}</td><td className="p-2 text-right">{r.total}</td>
                <td className="p-2 text-right font-semibold">{r.paid}</td><td className="p-2 text-right">{naira(r.paidNGN)}</td><td className="p-2 whitespace-nowrap">{r.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
