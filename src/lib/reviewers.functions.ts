import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Reviews page: trials, open reviews and this week's count for the signed-in person. */
export const getReviewHub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { reviewHub } = await import("@/lib/reviewers.server");
    return reviewHub(context.userId);
  });

export const startReviewerTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ family: z.string().max(60) }).parse(d))
  .handler(async ({ data, context }) => {
    const { startTrial } = await import("@/lib/reviewers.server");
    return startTrial(context.userId, data.family);
  });

export const submitReviewerTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        trialId: z.string().uuid(),
        answers: z.record(
          z.string().uuid(),
          z.object({ grade: z.number(), reason: z.string().max(500) }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { submitTrial } = await import("@/lib/reviewers.server");
    return submitTrial(context.userId, data.trialId, data.answers);
  });

export const markReviewRework = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ jobId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { addRework } = await import("@/lib/reviewers.server");
    return addRework(context.userId, data.jobId);
  });

export const gradeReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        jobId: z.string().uuid(),
        grade: z.number(),
        reason: z.string().max(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { gradeJob } = await import("@/lib/reviewers.server");
    return gradeJob(context.userId, data.jobId, data.grade, data.reason);
  });
