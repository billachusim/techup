import { createFileRoute } from "@tanstack/react-router";

// Tech Faculty Certified test. GET ?ref=TFO-…[&track=…] returns the buyer's
// state (and the questions for a track, without answers). POST {ref, track,
// name, answers} grades on the server and issues the certificate on a pass.
// See src/lib/certified.server.ts.
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const Route = createFileRoute("/api/certified")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const [{ supabaseAdmin }, { getCertifiedState, publicQuestions }, { isCertifiedTrack }] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/certified.server"),
          import("@/data/certified"),
        ]);
        const url = new URL(request.url);
        try {
          const state = await getCertifiedState(supabaseAdmin as never, url.searchParams.get("ref"));
          if (!state.ok) return json({ error: state.message }, state.status);
          const track = url.searchParams.get("track");
          const questions =
            isCertifiedTrack(track) && state.attemptsLeft > 0 && (!state.track || state.track === track)
              ? publicQuestions(track)
              : undefined;
          return json({ ...state, questions });
        } catch (e) {
          console.error("certified GET error", (e as Error).message);
          return json({ error: "Something went wrong. Please try again." }, 500);
        }
      },
      POST: async ({ request }) => {
        const [{ supabaseAdmin }, { submitCertified }, { sendTemplateEmail }] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/certified.server"),
          import("@/lib/email-templates/send-email"),
        ]);
        let body: { ref?: string; track?: unknown; name?: unknown; answers?: unknown };
        try {
          body = await request.json();
        } catch {
          return json({ error: "Invalid request" }, 400);
        }
        try {
          const result = await submitCertified(
            supabaseAdmin as never,
            { ref: body.ref ?? null, track: body.track, name: body.name, answers: body.answers },
            (to, templateData, idempotencyKey) =>
              sendTemplateEmail("certificate-issued", to, { templateData, idempotencyKey }).then(() => undefined),
          );
          if (!result.ok) return json({ error: result.message }, result.status);
          return json(result);
        } catch (e) {
          console.error("certified POST error", (e as Error).message);
          return json({ error: "Something went wrong. Please try again." }, 500);
        }
      },
    },
  },
});
