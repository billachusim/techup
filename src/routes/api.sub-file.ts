import { createFileRoute } from "@tanstack/react-router";

// Evidence photo links in the Finance Master (Submissions / Evidence items): a signed, lasting
// link that hands out a fresh 10-minute file URL each time a desk opens it.
export const Route = createFileRoute("/api/sub-file")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const { openFileLink } =
          await import("@/lib/talent-submissions.server");
        const target = await openFileLink(
          url.searchParams.get("f") ?? "",
          url.searchParams.get("s") ?? "",
        );
        if (!target)
          return new Response("This link is not valid.", { status: 404 });
        return Response.redirect(target, 302);
      },
    },
  },
});
