import { createFileRoute } from "@tanstack/react-router";

// Called by the Finance Master Apps Script (syncTaskBank) with a Google identity token.
// Body: { tasks: SheetTask[], claims: SheetClaimRow[] }. Returns recent claims for the sheet.
export const Route = createFileRoute("/api/task-bank-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: { tasks?: unknown; claims?: unknown; levels?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const { syncTaskBank } = await import("@/lib/task-bank.server");
        try {
          return Response.json(await syncTaskBank({ tasks: body.tasks as never, claims: body.claims as never, levels: body.levels as never }));
        } catch (e) {
          console.error("task-bank-sync error", (e as Error).message);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
      },
    },
  },
});
