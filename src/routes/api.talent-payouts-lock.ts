import { createFileRoute } from "@tanstack/react-router";

// Finance Master Apps Script (Payouts.gs) with a Google identity token.
// Body: { runId, rows: LockRow[], hold: { on, note }, paidPrIds: string[] }. paidPrIds =
// sheet rows marked paid (weekly file mode), which mark their queued items paid. The first call for a run locks it;
// later calls only refresh HR/GM clearances, Fraud log flags and the sheet hold cell.
export const Route = createFileRoute("/api/talent-payouts-lock")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: { runId?: string; rows?: unknown; hold?: { on: boolean; note?: string }; paidPrIds?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        if (body.rows !== undefined && !Array.isArray(body.rows)) return Response.json({ error: "rows must be an array" }, { status: 400 });
        const paidPrIds = Array.isArray(body.paidPrIds) ? body.paidPrIds.map(String).slice(0, 2000) : undefined;
        const { lockRun } = await import("@/lib/talent-payouts-run.server");
        try {
          return Response.json(await lockRun({ runId: body.runId, rows: body.rows as never, hold: body.hold, paidPrIds }));
        } catch (e) {
          return Response.json({ error: (e as Error).message }, { status: 400 });
        }
      },
    },
  },
});
