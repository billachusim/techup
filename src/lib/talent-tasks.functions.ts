import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SubmitInput = z.object({
  claimId: z.string().uuid(),
  // Older dashboards send one `url`; the Tasks page sends `links` and photos (Bill, 5 Dec 2026).
  url: z.string().trim().max(600).optional(),
  links: z.array(z.string().trim().max(600)).max(10).optional(),
  files: z
    .array(
      z.object({
        path: z.string().min(3).max(300),
        name: z.string().max(200).optional(),
        mime: z.string().max(100).optional(),
      }),
    )
    .max(10)
    .optional(),
  note: z.string().max(1000).optional(),
});

/**
 * Talent: submit the work for one of their claims (links and/or up to 10 photos). The work gets
 * a SUB number, the duplicate check runs first, and the AI checks a text free entry straight
 * away; everything else goes to the desk (Bill, 5 Dec 2026).
 */
export const submitTaskWork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => SubmitInput.parse(d))
  .handler(async ({ data, context }) => {
    const { recordSubmission } =
      await import("@/lib/talent-submissions.server");
    const res = await recordSubmission({
      claimId: data.claimId,
      userId: context.userId,
      links: [...(data.links ?? []), ...(data.url ? [data.url] : [])],
      note: data.note ?? "",
      files: (data.files ?? []).map((f) => ({
        bucket: "task-proofs" as const,
        path: f.path,
        name: f.name,
        mime: f.mime,
      })),
      source: "website",
    });
    if (!res.ok) return { ok: false as const, error: res.error };
    if (res.ai === "desk")
      return {
        ok: true as const,
        subId: res.subId,
        outcome: "for_staff" as const,
      };
    const { aiReviewTaskClaim } =
      await import("@/lib/talent-task-review.server");
    let outcome: Awaited<ReturnType<typeof aiReviewTaskClaim>> = "failed";
    try {
      outcome = await aiReviewTaskClaim(data.claimId);
    } catch (e) {
      // The 5-minute sweep picks it up again.
      console.error("instant task review failed", (e as Error).message);
    }
    return { ok: true as const, subId: res.subId, outcome };
  });
