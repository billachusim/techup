import { createFileRoute } from "@tanstack/react-router";

// Called by the Finance Master Apps Script (Submissions.gs) with a Google identity token,
// every few minutes. Body: { sheetHighestSub, decisions, ack, evidence } (see
// syncSubmissions). Returns the SUBs the sheet still needs (new ones, resubmits, AI results).
export const Route = createFileRoute("/api/talent-submissions-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } =
          await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request)))
          return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: Record<string, unknown>;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 5000) : []);
        const { syncSubmissions } =
          await import("@/lib/talent-submissions.server");
        try {
          return Response.json(
            await syncSubmissions({
              sheetHighestSub: Number(body.sheetHighestSub) || 0,
              decisions: list(body.decisions) as never,
              ack: list(body.ack) as never,
              ackItems: list(body.ackItems) as never,
              evidence: list(body.evidence) as never,
            }),
          );
        } catch (e) {
          console.error("talent-submissions-sync error", (e as Error).message);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
      },
    },
  },
});
