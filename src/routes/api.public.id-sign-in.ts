import { createFileRoute } from "@tanstack/react-router";

// Sign in with a Talent, Faculty or Business ID plus password; see id-sign-in.server.
export const Route = createFileRoute("/api/public/id-sign-in")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const { handleIdSignIn } = await import("@/lib/id-sign-in.server");
        return handleIdSignIn(request);
      },
    },
  },
});
