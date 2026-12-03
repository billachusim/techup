import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SubmitInput = z.object({
  claimId: z.string().uuid(),
  url: z.string().trim().min(8).max(600),
  note: z.string().max(1000).optional(),
});

/**
 * Talent: submit the work for one of their claims, then have the AI check it straight away
 * (Bill, 3 Dec 2026). Returns once it is checked, or left for HR.
 */
export const submitTaskWork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => SubmitInput.parse(d))
  .handler(async ({ data, context }) => {
    // The RPC checks the claim belongs to the signed-in talent and is still open.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (context.supabase as any).rpc("submit_task_work", { p_claim: data.claimId, p_url: data.url, p_note: data.note ?? "" });
    if (error) return { ok: false as const, error: error.message as string };
    const { aiReviewTaskClaim } = await import("@/lib/talent-task-review.server");
    let outcome: Awaited<ReturnType<typeof aiReviewTaskClaim>> = "failed";
    try {
      outcome = await aiReviewTaskClaim(data.claimId);
    } catch (e) {
      // The 5-minute sweep picks it up again.
      console.error("instant task review failed", (e as Error).message);
    }
    return { ok: true as const, outcome };
  });
