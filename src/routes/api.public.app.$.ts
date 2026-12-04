import { createFileRoute } from "@tanstack/react-router";

// Mobile app API (Tech Faculty app, Bill 4 Dec 2026). The app sends the signed-in user's
// Supabase access token as "Authorization: Bearer <token>", and each action runs the SAME
// server function the website uses, so the app gets the same instant AI review, class pack,
// onboarding and staff alerts. The functions' own auth middleware checks the token.
// No new AI calls: instant reviews only do now what the 5-minute sweep would do anyway.

type Fn = (opts: { data?: unknown }) => Promise<unknown>;

async function action(name: string): Promise<Fn | null> {
  switch (name) {
    case "submit-task":
      return (await import("@/lib/talent-tasks.functions"))
        .submitTaskWork as unknown as Fn;
    case "review-work":
      return (await import("@/lib/student-review.functions"))
        .requestAiWorkReview as unknown as Fn;
    case "class-pack":
      return (await import("@/lib/student-review.functions"))
        .getClassPack as unknown as Fn;
    case "open-videos":
      return (await import("@/lib/student-review.functions"))
        .openClassVideos as unknown as Fn;
    case "brief-class":
      return (await import("@/lib/student-review.functions"))
        .briefNextClass as unknown as Fn;
    case "notify-work":
      return (await import("@/lib/student-onboarding.functions"))
        .notifyStudentWork as unknown as Fn;
    case "onboard":
      return (await import("@/lib/student-onboarding.functions"))
        .onboardStudent as unknown as Fn;
    case "notify-hiring":
      return (await import("@/lib/public-requests.functions"))
        .notifyHiringRequest as unknown as Fn;
    case "marketplace-event":
      return (await import("@/lib/marketplace-emails.functions"))
        .notifyMarketplaceEvent as unknown as Fn;
    case "talent-board":
      return (await import("@/lib/talent-board.functions"))
        .getTalentBoard as unknown as Fn;
    default:
      return null;
  }
}

async function handle(request: Request, splat: string) {
  const fn = await action(splat.replace(/\/+$/, ""));
  if (!fn) return Response.json({ error: "Unknown action" }, { status: 404 });
  let data: unknown = undefined;
  if (request.method === "POST") {
    try {
      data = await request.json();
    } catch {
      data = undefined;
    }
  }
  try {
    const result = await fn(data === undefined ? {} : { data });
    return Response.json(result ?? { ok: true });
  } catch (e) {
    const msg = (e as Error).message ?? "Error";
    const status = msg.startsWith("Unauthorized") ? 401 : 400;
    if (status !== 401) console.error("app api", splat, msg);
    return Response.json(
      {
        error:
          status === 401
            ? "Please sign in again."
            : "Could not do that right now.",
      },
      { status },
    );
  }
}

export const Route = createFileRoute("/api/public/app/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => handle(request, params._splat ?? ""),
      POST: async ({ request, params }) => handle(request, params._splat ?? ""),
    },
  },
});
