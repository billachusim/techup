import { SLACK_LINK } from "@/data/coursePrograms";
import { talentIdFor } from "@/lib/talent";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, ClipboardList, Loader2, MessageCircle, Slack } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { CLAIM_STEPS, TASK_FAMILIES, ladderRank, levelPayNote, naira, normaliseStep, payFor, taskLabel, type ClaimStatus } from "@/lib/task-bank";
import { cn } from "@/lib/utils";
import { taskSubmissionUrl } from "@/lib/talent-trust";

// task_bank / task_claims are new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Task = { id: string; family: string; title: string; done_when: string | null; use_as: string; trial_pay: string | null; contractor_pay: string | null; min_level: string; sort: number };
type Claim = { id: string; task_id: string; task_title: string; status: ClaimStatus; is_entry: boolean; fit_score: number | null; claimed_at: string };

const STEP_LABEL: Record<ClaimStatus, string> = { claimed: "Claimed", submitted: "Submitted", approved: "Approved", paid: "Paid", released: "Released" };
const MAX_HELD = 2;

/**
 * Tasks on the talent dashboard (Bill, 27 Nov 2026): claim only, no submission here.
 * After the free entry task is approved, talent see live tasks from their role family and
 * hold up to 2 at a time. Status moves on its own as HR/GM update the sheet:
 * Claimed -> Submitted -> Approved -> Paid.
 */
const TalentTasks = ({ profileId, family: initialFamily, step: rawStep }: { profileId: string; family: string | null; step?: string | null }) => {
  const step = normaliseStep(rawStep);
  const { toast } = useToast();
  const [family, setFamily] = useState<string | null>(initialFamily);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: t }, { data: c }] = await Promise.all([
      db.from("task_bank").select("id, family, title, done_when, use_as, trial_pay, contractor_pay, min_level, sort").order("sort"),
      db.from("task_claims").select("id, task_id, task_title, status, is_entry, fit_score, claimed_at").eq("talent_profile_id", profileId).order("claimed_at", { ascending: false }).limit(30),
    ]);
    setTasks((t ?? []) as Task[]);
    setClaims((c ?? []) as Claim[]);
  }, [profileId]);

  useEffect(() => {
    load();
  }, [load]);

  const pickFamily = async (f: string) => {
    setBusy(f);
    const { error } = await db.rpc("set_my_task_family", { p_family: f });
    setBusy(null);
    if (error) {
      toast({ title: "Could not save", description: error.message, variant: "destructive" });
      return;
    }
    setFamily(f);
  };

  const claim = async (taskId: string) => {
    setBusy(taskId);
    const { error } = await db.rpc("claim_task", { p_task_id: taskId });
    setBusy(null);
    if (error) {
      toast({ title: "Could not claim this task", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Task chosen", description: "Do the work, then submit it in Slack (DM). Trial tasks can also go on WhatsApp." });
    load();
  };

  const rate = async (claimId: string, score: number) => {
    const { error } = await db.rpc("rate_task_fit", { p_claim: claimId, p_score: score });
    if (!error) setClaims((cs) => cs.map((c) => (c.id === claimId ? { ...c, fit_score: score } : c)));
  };

  if (tasks === null) return <Loader2 className="animate-spin text-muted-foreground" />;

  const entryApproved = claims.some((c) => c.status === "approved" || c.status === "paid");
  // Bill, 2 Dec 2026: once an entry task is claimed or submitted, stop offering the entry-task chooser.
  const entryInProgress = claims.some((c) => c.is_entry && (c.status === "claimed" || c.status === "submitted"));
  const held = claims.filter((c) => c.status === "claimed" && !c.is_entry);
  const heldAny = claims.filter((c) => c.status === "claimed");
  const visibleClaims = claims.filter((c) => c.status !== "released").slice(0, 8);
  const sortedClaims = [...visibleClaims].sort((a, b) => (a.status === "claimed" ? -1 : 0) - (b.status === "claimed" ? -1 : 0));
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const heldIds = new Set(heldAny.map((c) => c.task_id));
  const entryOpen = tasks.filter((t) => t.family === family && /^(free entry|both)/i.test(t.use_as) && !heldIds.has(t.id));
  const open = tasks
    .filter((t) => t.family === family && !/^free entry/i.test(t.use_as) && !heldIds.has(t.id) && ladderRank(t.min_level) <= ladderRank(step))
    // Tasks made for their level first.
    .sort((a, b) => ladderRank(b.min_level) - ladderRank(a.min_level) || a.sort - b.sort);

  return (
    <section id="tasks" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <ClipboardList size={18} className="text-primary" /> Your tasks
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="mr-1.5 inline-block rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-foreground">{step}</span>
          {levelPayNote(step)}
        </p>
      </div>

      {!family ? (
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="font-semibold">Which kind of work fits you best?</p>
          <p className="mt-1 text-sm text-muted-foreground">We show you tasks from this area. You can change it later.</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TASK_FAMILIES.map((f) => (
              <Button key={f} variant="outline" className="min-h-11 justify-start" disabled={busy !== null} onClick={() => pickFamily(f)}>
                {busy === f ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
                {f}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Showing tasks for <strong className="text-foreground">{family}</strong> ·{" "}
          <button type="button" className="inline-flex min-h-11 items-center font-medium text-link hover:underline" onClick={() => setFamily(null)}>
            change
          </button>
        </p>
      )}

      {sortedClaims.length > 0 && (
        <div className="space-y-3">
          {sortedClaims.map((c) => {
            const t = taskById.get(c.task_id);
            const stepIndex = CLAIM_STEPS.indexOf(c.status);
            return (
              <article key={c.id} className={cn("rounded-2xl border bg-card p-5 shadow-sm", c.status === "claimed" ? "border-primary/60 shadow-md ring-1 ring-primary/20" : "border-border")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">
                      {c.is_entry ? "Free entry task" : t?.family ?? "Task"}
                    </p>
                    <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel({ id: c.task_id, title: c.task_title })}</h3>
                  </div>
                  <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">{STEP_LABEL[c.status]}</span>
                </div>
                <ol className="mt-3 flex items-center gap-1 text-[11px] sm:text-xs" aria-label="Task status">
                  {CLAIM_STEPS.map((s, i) => (
                    <li key={s} className="flex flex-1 items-center gap-1">
                      {i <= stepIndex ? <CheckCircle2 size={14} className="shrink-0 text-primary" /> : <Circle size={14} className="shrink-0 text-muted-foreground/50" />}
                      <span className={i <= stepIndex ? "font-medium" : "text-muted-foreground"}>{STEP_LABEL[s]}</span>
                      {i < CLAIM_STEPS.length - 1 && <span className="mx-1 h-px flex-1 bg-border" />}
                    </li>
                  ))}
                </ol>
                {c.status === "claimed" && (
                  <div className="mt-4 space-y-2 text-sm">
                    {c.is_entry && <p className="text-muted-foreground">This is a free entry task. Once it is approved, paid tasks open up for you.</p>}
                    {t?.done_when && (
                      <p>
                        <span className="font-medium">Done when:</span> <span className="text-muted-foreground">{t.done_when}</span>
                      </p>
                    )}
                    {t && !c.is_entry && payFor(t, step) && (
                      <p>
                        <span className="font-medium">Pay:</span> <span className="text-muted-foreground">{naira(payFor(t, step))}</span>
                      </p>
                    )}
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted/50 p-3">
                      <Slack size={14} className="text-primary" /> Submit your work in Slack (DM) with your Talent ID {talentIdFor(profileId)}, that is a must.{" "}
                      <a href={SLACK_LINK} target="_blank" rel="noopener noreferrer" className="text-link hover:underline">Not on Slack yet? Join here</a>.
                    </p>
                    {/* Bill, 2 Dec 2026: one WhatsApp option, for Trial-level tasks only (free entry and paid).
                        Slack is needed to move up to Contractor. */}
                    {(c.is_entry || step === "Trial") && (
                      <>
                        <p className="text-muted-foreground">
                          Trial tasks (free and paid) can also be sent on WhatsApp with the button below. We review it the same day. Join Slack soon: you need it to move up to Contractor.
                        </p>
                        <Button asChild size="sm" variant="outline" className="min-h-11 gap-2">
                          <a href={taskSubmissionUrl({ id: c.task_id, title: `${c.task_title} (Talent ID ${talentIdFor(profileId)})` })} target="_blank" rel="nofollow noopener noreferrer">
                            <MessageCircle size={16} /> Submit via WhatsApp
                          </a>
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {c.status !== "claimed" && c.fit_score === null && (
                  <div className="mt-4">
                    <p className="text-sm font-medium">Did this task fit you?</p>
                    <div className="mt-1.5 flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => rate(c.id, n)}
                          className="h-11 w-11 shrink-0 rounded-full border border-border text-sm font-medium hover:border-primary hover:bg-primary/10"
                          aria-label={`${n} out of 5`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {family && !entryApproved && !entryInProgress && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-primary/50 bg-primary/5 p-4 text-sm shadow-sm">
            <p className="font-semibold">Choose a free entry task</p>
            <p className="mt-1 text-muted-foreground">
              Pick one below, do it, and submit it in Slack (DM) or on WhatsApp. The same tasks also come to you by Slack DM. After that, paid tasks open up for you to choose.
            </p>
          </div>
          {entryOpen.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
              We also send your free entry task on Slack the same day you join. No rush: do it at your own pace. You can also pick a different area above.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {entryOpen.map((t) => (
                <article key={t.id} className="flex flex-col justify-between rounded-2xl border border-border border-t-2 border-t-primary bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Free entry task</p>
                    <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel(t)}</h3>
                    {t.done_when && <p className="mt-2 text-sm text-muted-foreground">Done when: {t.done_when}</p>}
                  </div>
                  <Button className="mt-4 w-full" disabled={busy !== null} onClick={() => claim(t.id)}>
                    {busy === t.id ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
                    Choose this task
                  </Button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {family && entryApproved && (
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <p className="font-semibold">Open tasks for you</p>
            <p className="text-xs text-muted-foreground">
              Holding {held.length} of {MAX_HELD}
            </p>
          </div>
          {open.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
              No open tasks in this area right now. New ones are added every week.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {open.map((t) => (
                <article key={t.id} className="flex flex-col justify-between rounded-2xl border border-border border-t-2 border-t-primary bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{t.family}</p>
                    <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel(t)}</h3>
                    {t.done_when && <p className="mt-2 text-sm text-muted-foreground">Done when: {t.done_when}</p>}
                    {payFor(t, step) && <p className="mt-2 text-sm text-foreground/80">{naira(payFor(t, step))}</p>}
                    {ladderRank(t.min_level) > 0 && (
                      <p className="mt-1 text-xs font-medium text-link">{t.min_level} task</p>
                    )}
                  </div>
                  <Button className="mt-4 w-full" disabled={held.length >= MAX_HELD || busy !== null} onClick={() => claim(t.id)}>
                    {busy === t.id ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
                    {held.length >= MAX_HELD ? "Submit a task to claim more" : "Claim this task"}
                  </Button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default TalentTasks;
