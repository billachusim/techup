import { createFileRoute } from "@tanstack/react-router";

// Called by the Apps Script (syncBusinesses) with a Google identity token.
// Body: { updates: [{ id, stage, verified, notes }] } from the Leads Master "Businesses" tab.
// Returns every business so the script can rewrite the tab.
export const Route = createFileRoute("/api/businesses-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { googleSyncAllowed } = await import("@/lib/google-sync-auth.server");
        if (!(await googleSyncAllowed(request))) return Response.json({ error: "Not allowed" }, { status: 401 });
        let body: { updates?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const { syncBusinesses } = await import("@/lib/businesses-sync.server");
        try {
          return Response.json(await syncBusinesses(Array.isArray(body.updates) ? (body.updates as never) : []));
        } catch (e) {
          console.error("businesses-sync error", (e as Error).message);
          return Response.json({ error: "Sync failed" }, { status: 500 });
        }
      },
    },
  },
});
