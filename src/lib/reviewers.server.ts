// Server-only: reviewer trials, review jobs and grades (Bill, 6 Dec 2026). Jobs are assigned and
// their TF Work chats opened by the database (app_review_tick, every 10 minutes); this file is what
// a reviewer does on techfaculty.ng/talent/reviews.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { TASK_FAMILIES } from "@/lib/task-bank";
import {
  isDrift,
  REVIEWER_ROLES,
  scoreTrial,
  shouldPause,
  SPOT_CHECK_EVERY,
  TRIAL_SIZE,
  validGrade,
} from "@/lib/reviewers";

// New tables are not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

type Family = (typeof TASK_FAMILIES)[number];
const isFamily = (f: string): f is Family =>
  (TASK_FAMILIES as readonly string[]).includes(f);

type SubRow = {
  id: string;
  sub_id: string;
  task_id: string;
  task_title: string;
  links: string[];
  note: string | null;
  files: ({ url: string } | { bucket: string; path: string; name?: string })[];
  talent_profile_id: string | null;
  staff_grade?: number | null;
  review_grade?: number | null;
};

async function evidence(s: SubRow) {
  const { fileLink } = await import("@/lib/talent-submissions.server");
  const files: string[] = [];
  for (const f of s.files ?? [])
    files.push("url" in f ? f.url : await fileLink(f.bucket, f.path));
  return {
    id: s.id,
    sub: s.sub_id,
    taskTitle: s.task_title,
    links: s.links ?? [],
    files,
    note: s.note ?? "",
  };
}

async function profileOf(userId: string) {
  const { data } = await db
    .from("talent_profiles")
    .select("id, full_name, email")
    .eq("user_id", userId)
    .maybeSingle();
  return data as {
    id: string;
    full_name: string | null;
    email: string | null;
  } | null;
}

async function taskIdsFor(family: string): Promise<string[]> {
  const { data } = await db.from("task_bank").select("id").eq("family", family);
  return ((data ?? []) as { id: string }[]).map((r) => r.id);
}

/** Everything the Reviews page shows for one person. */
export async function reviewHub(userId: string) {
  const prof = await profileOf(userId);
  const [{ data: reviewerRows }, { data: trials }, { data: roles }] =
    await Promise.all([
      db
        .from("talent_reviewers")
        .select("family, status")
        .eq("user_id", userId),
      db
        .from("review_trials")
        .select("id, family, status, items, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      db
        .from("talent_roles")
        .select("id, slug")
        .in("slug", Object.values(REVIEWER_ROLES)),
    ]);
  const roleIds = new Map(
    ((roles ?? []) as { id: string; slug: string }[]).map((r) => [
      r.slug,
      r.id,
    ]),
  );
  let applied = new Set<string>();
  if (prof) {
    const { data: apps } = await db
      .from("talent_applications")
      .select("role_id")
      .eq("talent_profile_id", prof.id)
      .in("role_id", [...roleIds.values()]);
    applied = new Set(
      ((apps ?? []) as { role_id: string }[]).map((a) => a.role_id),
    );
  }
  const families = [];
  for (const f of TASK_FAMILIES) {
    const slug = REVIEWER_ROLES[f];
    const rv = (
      (reviewerRows ?? []) as { family: string; status: string }[]
    ).find((r) => r.family === f);
    const trial = (
      (trials ?? []) as {
        id: string;
        family: string;
        status: string;
        items: string[];
        created_at: string;
      }[]
    ).find((t) => t.family === f);
    let trialItems: Awaited<ReturnType<typeof evidence>>[] = [];
    if (trial?.status === "open") {
      const { data: subs } = await db
        .from("talent_submissions")
        .select(
          "id, sub_id, task_id, task_title, links, note, files, talent_profile_id",
        )
        .in("id", trial.items);
      for (const s of (subs ?? []) as SubRow[])
        trialItems.push(await evidence(s));
      trialItems = trial.items
        .map((id) => trialItems.find((x) => x.id === id)!)
        .filter(Boolean);
    }
    families.push({
      family: f,
      roleSlug: slug,
      applied: applied.has(roleIds.get(slug) ?? ""),
      reviewer: rv?.status ?? null,
      trial: trial
        ? {
            id: trial.id,
            status: trial.status,
            startedAt: trial.created_at,
            items: trialItems,
          }
        : null,
    });
  }

  const { data: jobs } = await db
    .from("review_jobs")
    .select(
      "id, kind, family, conversation_id, reworks, due_at, submission_id, talent_submissions(id, sub_id, task_id, task_title, links, note, files, talent_profile_id)",
    )
    .eq("reviewer_id", userId)
    .eq("status", "open")
    .order("due_at", { ascending: true });
  const open = [];
  for (const j of (jobs ?? []) as {
    id: string;
    kind: string;
    family: string;
    conversation_id: string | null;
    reworks: number;
    due_at: string;
    talent_submissions: SubRow;
  }[]) {
    open.push({
      id: j.id,
      kind: j.kind,
      family: j.family,
      chatId: j.conversation_id,
      reworks: j.reworks,
      dueAt: j.due_at,
      work: await evidence(j.talent_submissions),
    });
  }
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const { count } = await db
    .from("review_jobs")
    .select("id", { count: "exact", head: true })
    .eq("reviewer_id", userId)
    .eq("status", "graded")
    .gte("graded_at", weekAgo);
  return {
    hasProfile: !!prof,
    families,
    jobs: open,
    gradedThisWeek: count ?? 0,
  };
}

/** Starts (or returns) the trial for one family: 5 past pieces of work we already graded. */
export async function startTrial(userId: string, family: string) {
  if (!isFamily(family))
    return { ok: false as const, error: "Unknown family." };
  const prof = await profileOf(userId);
  if (!prof)
    return { ok: false as const, error: "Set up your talent profile first." };
  const { data: role } = await db
    .from("talent_roles")
    .select("id")
    .eq("slug", REVIEWER_ROLES[family])
    .maybeSingle();
  const { data: app } = role
    ? await db
        .from("talent_applications")
        .select("id")
        .eq("role_id", role.id)
        .eq("talent_profile_id", prof.id)
        .maybeSingle()
    : { data: null };
  if (!app)
    return { ok: false as const, error: "Apply for this Reviewer role first." };
  const { data: rv } = await db
    .from("talent_reviewers")
    .select("status")
    .eq("user_id", userId)
    .eq("family", family)
    .maybeSingle();
  if (rv)
    return {
      ok: false as const,
      error: "You are already a reviewer for this family.",
    };
  const { data: last } = await db
    .from("review_trials")
    .select("id, status, finished_at")
    .eq("user_id", userId)
    .eq("family", family)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last?.status === "open")
    return { ok: true as const, trialId: last.id as string };
  if (
    last?.status === "failed" &&
    last.finished_at &&
    Date.now() - new Date(last.finished_at).getTime() < 30 * 86400_000
  )
    return {
      ok: false as const,
      error: "You can take this trial again 30 days after your last try.",
    };

  const ids = await taskIdsFor(family);
  const { data: pool } = ids.length
    ? await db
        .from("talent_submissions")
        .select("id, talent_profile_id")
        .in("task_id", ids)
        .not("staff_grade", "is", null)
        .neq("talent_profile_id", prof.id)
        .limit(200)
    : { data: [] };
  const picks = ((pool ?? []) as { id: string }[])
    .map((p) => ({ p, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .slice(0, TRIAL_SIZE)
    .map((x) => x.p.id);
  if (picks.length < TRIAL_SIZE)
    return {
      ok: false as const,
      error:
        "The trial for this family opens soon. We'll message you on Tech Faculty Work when it's ready.",
    };
  const { data: t, error } = await db
    .from("review_trials")
    .insert({ user_id: userId, family, items: picks })
    .select("id")
    .single();
  if (error)
    return {
      ok: false as const,
      error: "Could not start the trial. Please try again.",
    };
  return { ok: true as const, trialId: t.id as string };
}

/** Grades the 5 trial items. Passing makes them a reviewer for that family straight away. */
export async function submitTrial(
  userId: string,
  trialId: string,
  answers: Record<string, { grade: number; reason: string }>,
) {
  const { data: t } = await db
    .from("review_trials")
    .select("id, user_id, family, items, status")
    .eq("id", trialId)
    .maybeSingle();
  if (!t || t.user_id !== userId || t.status !== "open")
    return { ok: false as const, error: "This trial is not open." };
  for (const id of t.items as string[]) {
    const a = answers[id];
    if (!a || !validGrade(a.grade) || !String(a.reason ?? "").trim())
      return {
        ok: false as const,
        error:
          "Give every piece of work a grade from 0 to 10 and a short reason.",
      };
  }
  const { data: subs } = await db
    .from("talent_submissions")
    .select("id, staff_grade")
    .in("id", t.items);
  const ours = new Map(
    ((subs ?? []) as { id: string; staff_grade: number }[]).map((s) => [
      s.id,
      Number(s.staff_grade),
    ]),
  );
  const pairs = (t.items as string[]).map((id) => ({
    ours: ours.get(id) ?? 0,
    theirs: answers[id].grade,
  }));
  const res = scoreTrial(pairs);
  const clean = Object.fromEntries(
    (t.items as string[]).map((id) => [
      id,
      {
        grade: answers[id].grade,
        reason: String(answers[id].reason).trim().slice(0, 500),
      },
    ]),
  );
  await db
    .from("review_trials")
    .update({
      answers: clean,
      status: res.passed ? "passed" : "failed",
      result: { pairs, ...res },
      finished_at: new Date().toISOString(),
    })
    .eq("id", t.id);
  if (res.passed) {
    await db
      .from("talent_reviewers")
      .upsert(
        { user_id: userId, family: t.family, status: "active" },
        { onConflict: "user_id,family" },
      );
  }
  return { ok: true as const, passed: res.passed };
}

async function ownJob(userId: string, jobId: string) {
  const { data } = await db
    .from("review_jobs")
    .select(
      "id, reviewer_id, status, kind, reworks, submission_id, conversation_id, family",
    )
    .eq("id", jobId)
    .maybeSingle();
  return data && data.reviewer_id === userId && data.status === "open"
    ? data
    : null;
}

/** Counts one round of changes asked for in the review chat (up to 3). */
export async function addRework(userId: string, jobId: string) {
  const j = await ownJob(userId, jobId);
  if (!j || j.kind !== "main")
    return { ok: false as const, error: "This review is not open." };
  if (j.reworks >= 3)
    return {
      ok: false as const,
      error: "That's the 3rd round already. Please give your final grade.",
    };
  await db
    .from("review_jobs")
    .update({
      reworks: j.reworks + 1,
      due_at: new Date(Date.now() + 48 * 3600_000).toISOString(),
    })
    .eq("id", j.id);
  return { ok: true as const, reworks: j.reworks + 1 };
}

async function ownerPost(chat: string, text: string) {
  const { data: owner } = await db.rpc("app_work_owner_id");
  if (!owner) return;
  await db.from("app_messages").insert({
    conversation_id: chat,
    sender_id: owner,
    body: text,
    source: "app",
    author_label: "Tech Faculty",
  });
}

/** The final grade: written to the SUB (main) or compared with the first grade (spot check). */
export async function gradeJob(
  userId: string,
  jobId: string,
  grade: number,
  reason: string,
) {
  const j = await ownJob(userId, jobId);
  if (!j) return { ok: false as const, error: "This review is not open." };
  if (!validGrade(grade))
    return { ok: false as const, error: "Give a grade from 0 to 10." };
  const why = reason.trim().slice(0, 300);
  if (!why) return { ok: false as const, error: "Add a one-line reason." };
  const now = new Date().toISOString();
  const { data: done } = await db
    .from("review_jobs")
    .update({ status: "graded", grade, reason: why, graded_at: now })
    .eq("id", j.id)
    .eq("status", "open")
    .select("id");
  if (!done?.length)
    return { ok: false as const, error: "This review is not open." };

  if (j.kind === "main") {
    await db
      .from("talent_submissions")
      .update({
        review_grade: grade,
        review_reason: why,
        reviewed_by: userId,
        reviewed_at: now,
        sheet_synced_at: null,
        updated_at: now,
      })
      .eq("id", j.submission_id);
    if (j.conversation_id) {
      await ownerPost(
        j.conversation_id,
        "The reviewer has given the final grade. Thank you both. This chat is now closed and kept for our records.",
      );
      await db
        .from("app_conversations")
        .update({ archived_at: now })
        .eq("id", j.conversation_id);
    }
    if (Math.random() < 1 / SPOT_CHECK_EVERY) {
      await db.from("review_jobs").insert({
        submission_id: j.submission_id,
        family: j.family,
        kind: "spot",
      });
    }
    return { ok: true as const };
  }

  // Spot check: compare with the first reviewer; two drifts in their last 10 checks pause them.
  const { data: first } = await db
    .from("review_jobs")
    .select("reviewer_id, grade")
    .eq("submission_id", j.submission_id)
    .eq("kind", "main")
    .eq("status", "graded")
    .order("graded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (first?.reviewer_id && first.grade != null) {
    const { data: theirMain } = await db
      .from("review_jobs")
      .select("submission_id, grade")
      .eq("reviewer_id", first.reviewer_id)
      .eq("kind", "main")
      .eq("status", "graded");
    const mainBySub = new Map(
      ((theirMain ?? []) as { submission_id: string; grade: number }[]).map(
        (m) => [m.submission_id, Number(m.grade)],
      ),
    );
    const { data: spots } = mainBySub.size
      ? await db
          .from("review_jobs")
          .select("submission_id, grade")
          .eq("kind", "spot")
          .eq("status", "graded")
          .in("submission_id", [...mainBySub.keys()])
          .order("graded_at", { ascending: false })
          .limit(10)
      : { data: [] };
    const drifts = (
      (spots ?? []) as { submission_id: string; grade: number }[]
    ).filter((s) =>
      isDrift(
        mainBySub.get(s.submission_id) ?? Number(s.grade),
        Number(s.grade),
      ),
    ).length;
    if (shouldPause(drifts)) {
      await db
        .from("talent_reviewers")
        .update({
          status: "paused",
          paused_reason: `Spot checks: ${drifts} of the last ${spots?.length ?? 0} grades far from a second reviewer`,
        })
        .eq("user_id", first.reviewer_id)
        .eq("family", j.family);
    }
  }
  return { ok: true as const };
}

/** For the Finance Master sync: graded reviews the sheet's Reviews tab hasn't got yet (pay rows). */
export async function reviewsForSheet() {
  const { data } = await db
    .from("review_jobs")
    .select(
      "id, kind, family, reviewer_id, grade, reason, graded_at, talent_submissions(sub_id)",
    )
    .eq("status", "graded")
    .eq("pay_synced", false)
    .order("graded_at", { ascending: true })
    .limit(200);
  const out = [];
  for (const r of (data ?? []) as {
    id: string;
    kind: string;
    family: string;
    reviewer_id: string;
    grade: number;
    reason: string;
    graded_at: string;
    talent_submissions: { sub_id: string } | null;
  }[]) {
    const p = await profileOf(r.reviewer_id);
    out.push({
      job: r.id,
      kind: r.kind === "spot" ? "Spot check" : "Review",
      sub: r.talent_submissions?.sub_id ?? "",
      family: r.family,
      reviewer: p?.full_name ?? "",
      reviewerEmail: p?.email ?? "",
      grade: Number(r.grade),
      reason: r.reason ?? "",
      gradedAt: r.graded_at,
    });
  }
  return out;
}

export async function ackReviews(ids: string[]) {
  const ok = ids.filter((id) => /^[0-9a-f-]{36}$/.test(id));
  if (ok.length)
    await db.from("review_jobs").update({ pay_synced: true }).in("id", ok);
  return ok.length;
}

export async function reviewerName(userId: string | null | undefined) {
  if (!userId) return "";
  return (await profileOf(userId))?.full_name ?? "";
}
