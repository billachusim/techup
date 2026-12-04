import { createFileRoute } from "@tanstack/react-router";

// Finance Master Apps Script (Payouts.gs) with a Google identity token.
// Body: { runId, rows: LockRow[], hold: { on, note } }. The first call for a run locks it;
// later calls only refresh HR/GM clearances, Fraud log flags and the sheet hold cell.
export const Route = createFileRoute("/api/talent-payouts-lock")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: { runId?: string; rows?: unknown; hold?: { on: boolean; note?: string } };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        if (body.rows !== undefined && !Array.isArray(body.rows)) return Response.json({ error: "rows must be an array" }, { status: 400 });
        const { lockRun } = await import("@/lib/talent-payouts-run.server");
        try {
          return Response.json(await lockRun({ runId: body.runId, rows: body.rows as never, hold: body.hold }));
        } catch (e) {
          return Response.json({ error: (e as Error).message }, { status: 400 });
        }
      },
    },
  },
});
