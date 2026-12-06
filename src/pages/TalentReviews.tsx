import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/contexts/UserContext";
import { Link } from "@/lib/router-compat";
import {
  getReviewHub,
  gradeReview,
  markReviewRework,
  startReviewerTrial,
  submitReviewerTrial,
} from "@/lib/reviewers.functions";

type Hub = Awaited<ReturnType<typeof getReviewHub>>;
type Work = Hub["jobs"][number]["work"];

const WORK_URL = "https://work.techfaculty.ng";
const due = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

function Evidence({ work }: { work: Work }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium">
        {work.sub} · {work.taskTitle}
      </p>
      {work.note && (
        <p className="whitespace-pre-wrap text-muted-foreground">{work.note}</p>
      )}
      <ul className="space-y-1">
        {[...work.links, ...work.files].map((l) => (
          <li key={l}>
            <a
              href={l}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 break-all text-link hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />{" "}
              {l.length > 70 ? `${l.slice(0, 70)}…` : l}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GradeBox({
  busy,
  onSave,
  label,
}: {
  busy: boolean;
  label: string;
  onSave: (grade: number, reason: string) => void;
}) {
  const [grade, setGrade] = useState("");
  const [reason, setReason] = useState("");
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <label className="text-sm">
        Grade /10
        <Input
          type="number"
          min={0}
          max={10}
          step={0.5}
          inputMode="decimal"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          className="mt-1 h-11 w-24"
        />
      </label>
      <label className="flex-1 text-sm">
        One-line reason
        <Input
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1 h-11"
        />
      </label>
      <Button
        className="h-11"
        disabled={busy || grade === "" || !reason.trim()}
        onClick={() => onSave(Number(grade), reason)}
      >
        {label}
      </Button>
    </div>
  );
}

/** /talent/reviews: Reviewer trials and review jobs (Bill, 6 Dec 2026). */
const TalentReviews = () => {
  const { isLoggedIn } = useUser();
  const { toast } = useToast();
  const [hub, setHub] = useState<Hub | null>(null);
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<
    Record<string, { grade: string; reason: string }>
  >({});

  const load = useCallback(async () => {
    try {
      setHub(await getReviewHub());
    } catch {
      setHub(null);
    }
  }, []);
  useEffect(() => {
    if (isLoggedIn) void load();
  }, [isLoggedIn, load]);

  const run = async <T extends { ok: boolean; error?: string }>(
    fn: () => Promise<T>,
    done?: (r: T) => void,
  ) => {
    setBusy(true);
    try {
      const r = await fn();
      if (!r.ok)
        toast({
          title: "Not done",
          description: r.error,
          variant: "destructive",
        });
      else done?.(r);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const trialOpen = hub?.families.find((f) => f.trial?.status === "open");

  return (
    <>
      <Header />
      <main className="pt-20">
        <TalentNav />
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <ClipboardCheck className="h-6 w-6" /> Reviews
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review other talents' work, give feedback in each review's Tech
              Faculty Work chat, then give your final grade here.
            </p>
          </div>

          {!isLoggedIn && (
            <p className="rounded-xl border p-4 text-sm">
              <Link
                to="/login?next=/talent/reviews"
                className="text-link hover:underline"
              >
                Sign in
              </Link>{" "}
              with your Tech Faculty account to see your reviews.
            </p>
          )}

          {hub && (
            <>
              {hub.jobs.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Your open reviews</h2>
                  {hub.jobs.map((j) => (
                    <div
                      key={j.id}
                      className="space-y-3 rounded-xl border bg-card p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="outline">
                          {j.kind === "spot" ? "Second opinion" : j.family}
                        </Badge>
                        <span className="text-muted-foreground">
                          Due {due(j.dueAt)}
                        </span>
                        {j.kind === "main" && (
                          <span className="text-muted-foreground">
                            Changes asked: {j.reworks}/3
                          </span>
                        )}
                      </div>
                      <Evidence work={j.work} />
                      {j.kind === "spot" ? (
                        <p className="text-xs text-muted-foreground">
                          Grade this work on your own. No chat is needed.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {j.chatId && (
                            <Button asChild variant="outline" className="h-11">
                              <a
                                href={`${WORK_URL}/?c=${j.chatId}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <MessageSquare className="mr-1 h-4 w-4" /> Open
                                review chat
                              </a>
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            className="h-11"
                            disabled={busy || j.reworks >= 3}
                            onClick={() =>
                              run(() =>
                                markReviewRework({ data: { jobId: j.id } }),
                              )
                            }
                          >
                            I asked for changes
                          </Button>
                        </div>
                      )}
                      <GradeBox
                        busy={busy}
                        label="Give final grade"
                        onSave={(grade, reason) =>
                          run(
                            () =>
                              gradeReview({
                                data: { jobId: j.id, grade, reason },
                              }),
                            () =>
                              toast({
                                title: "Grade saved",
                                description: `${j.work.sub} is done. Thank you.`,
                              }),
                          )
                        }
                      />
                    </div>
                  ))}
                </section>
              )}

              {trialOpen?.trial && (
                <section className="space-y-3 rounded-xl border bg-card p-4">
                  <h2 className="text-lg font-semibold">
                    Your trial: {trialOpen.family}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Grade these 5 pieces of past work out of 10, the way you
                    would grade real work for a paying client, with a short
                    reason for each.
                  </p>
                  {trialOpen.trial.items.map((w, i) => (
                    <div key={w.id} className="space-y-2 border-t pt-3">
                      <p className="text-xs text-muted-foreground">
                        Work {i + 1} of 5
                      </p>
                      <Evidence work={w} />
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                          type="number"
                          min={0}
                          max={10}
                          step={0.5}
                          inputMode="decimal"
                          placeholder="/10"
                          className="h-11 w-24"
                          value={answers[w.id]?.grade ?? ""}
                          onChange={(e) =>
                            setAnswers((a) => ({
                              ...a,
                              [w.id]: {
                                grade: e.target.value,
                                reason: a[w.id]?.reason ?? "",
                              },
                            }))
                          }
                        />
                        <Textarea
                          placeholder="Why this grade?"
                          maxLength={500}
                          rows={2}
                          value={answers[w.id]?.reason ?? ""}
                          onChange={(e) =>
                            setAnswers((a) => ({
                              ...a,
                              [w.id]: {
                                grade: a[w.id]?.grade ?? "",
                                reason: e.target.value,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                  <Button
                    className="h-11"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () =>
                          submitReviewerTrial({
                            data: {
                              trialId: trialOpen.trial!.id,
                              answers: Object.fromEntries(
                                Object.entries(answers)
                                  .filter(([id]) =>
                                    trialOpen.trial!.items.some(
                                      (w) => w.id === id,
                                    ),
                                  )
                                  .map(([id, a]) => [
                                    id,
                                    {
                                      grade: Number(a.grade),
                                      reason: a.reason,
                                    },
                                  ]),
                              ),
                            },
                          }),
                        (r) =>
                          toast({
                            title: (r as { passed?: boolean }).passed
                              ? "You passed"
                              : "Thank you",
                            description: (r as { passed?: boolean }).passed
                              ? "You are now a Reviewer. New review jobs will appear here and in Tech Faculty Work."
                              : "Not this time. You can try this trial again in 30 days.",
                          }),
                      )
                    }
                  >
                    Submit my grades
                  </Button>
                </section>
              )}

              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Reviewer roles</h2>
                {hub.families.map((f) => (
                  <div
                    key={f.family}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                  >
                    <span className="font-medium">{f.family}</span>
                    {f.reviewer === "active" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" /> Reviewer
                      </span>
                    ) : f.reviewer === "paused" ? (
                      <span className="text-muted-foreground">
                        Paused while we check a few grades
                      </span>
                    ) : f.trial?.status === "open" ? (
                      <span className="text-muted-foreground">
                        Trial in progress
                      </span>
                    ) : f.trial?.status === "failed" ? (
                      <span className="text-muted-foreground">
                        Not this time
                      </span>
                    ) : f.applied ? (
                      <Button
                        className="h-11"
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            startReviewerTrial({ data: { family: f.family } }),
                          )
                        }
                      >
                        Start the trial
                      </Button>
                    ) : (
                      <Button asChild variant="outline" className="h-11">
                        <Link to={`/talent/roles/${f.roleSlug}`}>
                          View and apply
                        </Link>
                      </Button>
                    )}
                  </div>
                ))}
                {hub.gradedThisWeek > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Reviews graded in the last 7 days: {hub.gradedThisWeek}
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default TalentReviews;
