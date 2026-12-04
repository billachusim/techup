import { createFileRoute } from "@tanstack/react-router";

// Finance Master Apps Script (Payouts.gs) with a Google identity token: fetch payout
// results not yet written to the sheet, and acknowledge the ones it wrote.
// Body: { ack?: string[] }.
export const Route = createFileRoute("/api/talent-payouts-results")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        const body = (await request.json().catch(() => ({}))) as { ack?: unknown };
        const run = await import("@/lib/talent-payouts-run.server");
        if (Array.isArray(body.ack) && body.ack.length) {
          return Response.json(await run.ackSheetResults(body.ack.map(String)));
        }
        return Response.json(await run.sheetResults());
      },
    },
  },
});
