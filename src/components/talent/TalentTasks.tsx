import { SLACK_LINK } from "@/data/coursePrograms";
import { talentIdFor } from "@/lib/talent";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, ClipboardList, ImagePlus, Loader2, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Textarea } from "@/components/ui/textarea";
import { submitTaskWork } from "@/lib/talent-tasks.functions";
import { MAX_SUBMISSIONS } from "@/lib/talent-task-review";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { CLAIM_STEPS, TASK_FAMILIES, ladderRank, levelPayNote, naira, normaliseStep, payFor, taskLabel, type ClaimStatus } from "@/lib/task-bank";
import { cn } from "@/lib/utils";
import { cleanLinks } from "@/lib/talent-submissions";
import { OUTREACH_RULE, entryTasksFor, taskGuide, type TaskGuide } from "@/lib/task-guides";

/** "How to pass" box: 3 checks + one example that passes. Open on the task they are doing. */
const HowToPass = ({ guide, open = false }: { guide?: TaskGuide; open?: boolean }) =>
  guide ? (
    <details open={open} className="mt-3 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
      <summary className="cursor-pointer font-semibold">How to pass</summary>
      {guide.outreach && <p className="mt-2 rounded-md bg-amber-500/10 p-2 font-medium text-foreground">{OUTREACH_RULE}</p>}
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
        {guide.checklist.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <p className="mt-2">
        <span className="font-medium">Example that passes:</span> <span className="text-muted-foreground">{guide.example}</span>
      </p>
      {guide.link && (
        <a href={guide.link.href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center font-medium text-link hover:underline">
          {guide.link.label}
        </a>
      )}
    </details>
  ) : null;

const WHATSAPP_COMMUNITY = "https://chat.whatsapp.com/C11MoicGernLS5dYqnhcbj";
const MAX_PHOTOS = 10;
type Photo = { path: string; name: string; mime: string; preview: string };

// task_bank / task_claims are new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Task = { id: string; family: string; title: string; done_when: string | null; use_as: string; trial_pay: string | null; contractor_pay: string | null; min_level: string; sort: number };
type Claim = {
  id: string;
  task_id: string;
  task_title: string;
  status: ClaimStatus;
  is_entry: boolean;
  fit_score: number | null;
  claimed_at: string;
  proof_url?: string | null;
  submit_count?: number | null;
  ai_status?: string | null;
  ai_verdict?: string | null;
  ai_feedback?: string | null;
  reviewed_by?: string | null;
  sub_id?: string | null;
};
const CLAIM_COLS = "id, task_id, task_title, status, is_entry, fit_score, claimed_at, proof_url, submit_count, ai_status, ai_verdict, ai_feedback, reviewed_by, sub_id";

const STEP_LABEL: Record<ClaimStatus, string> = { claimed: "Claimed", submitted: "In review", approved: "Approved", paid: "Paid", released: "Not approved" };
/** Sent back by the AI or a desk: the claim is open again and already has a SUB. */
const needsFix = (c: Claim) => c.status === "claimed" && !!c.sub_id;

/**
 * Tasks on the talent dashboard. Claimed -> Submitted -> Approved -> Paid.
 * Bill, 5 Dec 2026: this page is the main place to submit work (links and/or up to 10 photos).
 * Every submission gets a SUB number. The AI checks only text free entries; everything else
 * goes to the desk, who decide in the Finance Master, and the status here follows. TF Work is
 * where talents ask questions and get reviews; WhatsApp is only to keep in touch.
 */
const TalentTasks = ({ profileId, family: initialFamily, step: rawStep }: { profileId: string; family: string | null; step?: string | null }) => {
  const step = normaliseStep(rawStep);
  const { toast } = useToast();
  const [family, setFamily] = useState<string | null>(initialFamily);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { url: string; note: string }>>({});
  const [photos, setPhotos] = useState<Record<string, Photo[]>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const sendWork = useServerFn(submitTaskWork);

  const load = useCallback(async () => {
    const [{ data: t }, { data: c }] = await Promise.all([
      db.from("task_bank").select("id, family, title, done_when, use_as, trial_pay, contractor_pay, min_level, sort").order("sort"),
      db.from("task_claims").select(CLAIM_COLS).eq("talent_profile_id", profileId).order("claimed_at", { ascending: false }).limit(30),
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
    toast({ title: "Task chosen", description: "Do the work, then paste the link to it on this page and press Submit. We check it straight away." });
    load();
  };

  const addPhotos = async (c: Claim, list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    const have = photos[c.id] ?? [];
    if (have.length + files.length > MAX_PHOTOS) {
      toast({ title: `Up to ${MAX_PHOTOS} photos`, description: "Put the rest in a Google Doc and add its link.", variant: "destructive" });
      return;
    }
    setUploading(c.id);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Please sign in again");
      const added: Photo[] = [];
      for (const f of files) {
        if (f.size > 15 * 1024 * 1024) throw new Error(`${f.name} is over 15 MB`);
        const ext = (f.name.match(/\.(jpe?g|png|webp|heic)$/i)?.[1] ?? (f.type.split("/")[1] || "jpg")).toLowerCase().replace("jpeg", "jpg");
        const path = `${uid}/${c.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("task-proofs").upload(path, f, { contentType: f.type, upsert: false });
        if (error) throw new Error(error.message);
        added.push({ path, name: f.name.slice(0, 200), mime: f.type, preview: URL.createObjectURL(f) });
      }
      setPhotos((p) => ({ ...p, [c.id]: [...(p[c.id] ?? []), ...added] }));
    } catch (e) {
      toast({ title: "Could not add the photo", description: (e as Error).message, variant: "destructive" });
    } finally {
      setUploading(null);
    }
  };

  const submit = async (c: Claim) => {
    const d = drafts[c.id] ?? { url: "", note: "" };
    const links = cleanLinks(d.url);
    const pics = photos[c.id] ?? [];
    if (!links.length && !pics.length) {
      toast({ title: "Add your work", description: "Paste a link anyone can open (Google Doc, Drive, post or video), or add photos.", variant: "destructive" });
      return;
    }
    setBusy(c.id);
    setClaims((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: "submitted", ai_status: "running", ai_feedback: null, ai_verdict: null } : x)));
    try {
      const res = await sendWork({ data: { claimId: c.id, links, files: pics.map(({ path, name, mime }) => ({ path, name, mime })), note: d.note.trim() } });
      if (!res.ok) {
        toast({ title: "Could not submit", description: res.error, variant: "destructive" });
      } else {
        setPhotos((p) => ({ ...p, [c.id]: [] }));
        setDrafts((x) => ({ ...x, [c.id]: { url: "", note: "" } }));
        if (res.outcome === "approved") {
          toast({ title: `Approved (${res.subId})`, description: "Your free entry task passed. Paid tasks are open for you now." });
        } else if (res.outcome === "needs_changes") {
          toast({ title: "Almost there", description: "See the fix below, then submit again." });
        } else {
          toast({ title: `Submitted as ${res.subId}`, description: c.is_entry ? "HR will look at it today." : "HR will review it and approve it for pay." });
        }
      }
    } catch (e) {
      toast({ title: "Submitted", description: "We are checking it. Refresh this page in a few minutes.", variant: "default" });
      console.error(e);
    } finally {
      setBusy(null);
      load();
    }
  };

  const rate = async (claimId: string, score: number) => {
    const { error } = await db.rpc("rate_task_fit", { p_claim: claimId, p_score: score });
    if (!error) setClaims((cs) => cs.map((c) => (c.id === claimId ? { ...c, fit_score: score } : c)));
  };

  if (tasks === null) return <Loader2 className="animate-spin text-muted-foreground" />;

  const entryApproved = claims.some((c) => c.status === "approved" || c.status === "paid");
  const heldAny = claims.filter((c) => c.status === "claimed");
  const visibleClaims = claims.filter((c) => c.status !== "released").slice(0, 8);
  const sortedClaims = [...visibleClaims].sort((a, b) => (a.status === "claimed" ? -1 : 0) - (b.status === "claimed" ? -1 : 0));
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const heldIds = new Set(heldAny.map((c) => c.task_id));
  const entryOpen = entryTasksFor(tasks, family, heldIds);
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
                      {c.is_entry ? "Free entry task" : `Paid task${t?.family ? ` · ${t.family}` : ""}`}
                    </p>
                    <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel({ id: c.task_id, title: c.task_title })}</h3>
                  </div>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">{needsFix(c) ? "Needs a fix" : STEP_LABEL[c.status]}</span>
                    {c.sub_id && <span className="text-[11px] text-muted-foreground">{c.sub_id}</span>}
                  </span>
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
                {c.status === "claimed" && <HowToPass guide={taskGuide(c.task_id)} open />}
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
                    {needsFix(c) && !(c.ai_verdict === "needs_changes" && c.ai_feedback) && (
                      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                        <p className="font-medium">Needs a fix</p>
                        <p className="mt-1 text-muted-foreground">HR sent you what to fix in Tech Faculty Work. Fix it, then submit again here: it stays {c.sub_id}.</p>
                        <p className="mt-1 text-xs text-muted-foreground">Redos left: {Math.max(0, MAX_SUBMISSIONS - (c.submit_count ?? 0))}</p>
                      </div>
                    )}
                    {c.ai_verdict === "needs_changes" && c.ai_feedback && (
                      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                        <p className="font-medium">Needs a small fix</p>
                        <p className="mt-1 text-muted-foreground">{c.ai_feedback}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Redos left: {Math.max(0, MAX_SUBMISSIONS - (c.submit_count ?? 0))}
                        </p>
                      </div>
                    )}
                    <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
                      <label htmlFor={`proof-${c.id}`} className="font-medium">
                        Submit your work here
                      </label>
                      <Textarea
                        id={`proof-${c.id}`}
                        inputMode="url"
                        placeholder="Link(s) to your work: Google Doc, Drive, post or video. One per line."
                        value={drafts[c.id]?.url ?? ""}
                        onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: { url: e.target.value, note: d[c.id]?.note ?? "" } }))}
                        className="min-h-11"
                        rows={2}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        {(photos[c.id] ?? []).map((ph) => (
                          <span key={ph.path} className="relative">
                            <img src={ph.preview} alt={ph.name} className="h-14 w-14 rounded-md border border-border object-cover" />
                            <button
                              type="button"
                              aria-label={`Remove ${ph.name}`}
                              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card"
                              onClick={() => setPhotos((p) => ({ ...p, [c.id]: (p[c.id] ?? []).filter((x) => x.path !== ph.path) }))}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                        {(photos[c.id] ?? []).length < MAX_PHOTOS && (
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground hover:border-primary">
                            {uploading === c.id ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                            Add photos ({(photos[c.id] ?? []).length}/{MAX_PHOTOS})
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="sr-only"
                              disabled={uploading !== null || busy !== null}
                              onChange={(e) => {
                                addPhotos(c, e.target.files);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                      <Textarea
                        aria-label="Short note (optional)"
                        placeholder="Short note (optional): what you did, where it is posted"
                        value={drafts[c.id]?.note ?? ""}
                        onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: { url: d[c.id]?.url ?? "", note: e.target.value } }))}
                        className="min-h-[64px]"
                        maxLength={1000}
                      />
                      <p className="text-xs text-muted-foreground">
                        Google Docs and Drive files must be shared as "Anyone with the link". Screenshots and photos can go straight in above. Videos: paste the Drive or post link.
                      </p>
                      <Button className="min-h-11 w-full gap-2 sm:w-auto" disabled={busy !== null || uploading !== null} onClick={() => submit(c)}>
                        {busy === c.id ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        {needsFix(c) ? "Submit again" : "Submit for review"}
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button asChild variant="outline" className="min-h-11 gap-2">
                        <a href={SLACK_LINK} target="_blank" rel="noopener noreferrer">
                          <img src="/work-icons/icon-192.png" alt="" className="h-4 w-4 rounded-sm" /> Questions about this task? Tech Faculty Work
                        </a>
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Sign in to Tech Faculty Work with your existing Tech Faculty account. Your Talent ID is {talentIdFor(profileId)}.{" "}
                      <a href={WHATSAPP_COMMUNITY} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">
                        <MessageCircle size={12} /> Keep in touch on WhatsApp: discuss your tasks and join the community
                      </a>
                      .
                    </p>
                  </div>
                )}
                {c.status === "submitted" && (
                  <div className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">
                    {c.ai_status === "pending" || c.ai_status === "running" ? (
                      <p className="flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin text-primary" /> Checking your work now. This takes about a minute.
                      </p>
                    ) : (
                      <>
                        <p className="font-medium">{c.is_entry ? "With HR for a final look (usually the same day)." : "With HR for review and approval for pay."}</p>
                        {c.ai_feedback && <p className="mt-1 text-muted-foreground">{c.ai_feedback}</p>}
                      </>
                    )}
                  </div>
                )}
                {c.status === "approved" && c.reviewed_by === "ai" && c.is_entry && (
                  <p className="mt-4 flex items-start gap-2 rounded-lg bg-primary/10 p-3 text-sm">
                    <Sparkles size={14} className="mt-0.5 shrink-0 text-primary" />
                    <span>Approved. Paid tasks are open for you now: choose one below.{c.ai_feedback ? ` ${c.ai_feedback}` : ""}</span>
                  </p>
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

      {/* Bill, 2 Dec 2026: simple ladder. Entry level shows every matching free entry task not yet
          chosen (no number); once one is approved, only paid tasks that match them show (no cap).
          One note only, and the chooser says what kind of task it is. */}
      {family && !entryApproved && entryOpen.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-primary/50 bg-primary/5 p-4 text-sm shadow-sm">
            <p className="font-semibold">Choose a free entry task</p>
            <p className="mt-1 text-muted-foreground">Pick one, do it, then submit the link here. We check it within minutes, and once it passes, paid tasks open up for you.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {entryOpen.map((t) => (
              <article key={t.id} className="flex flex-col justify-between rounded-2xl border border-border border-t-2 border-t-primary bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Free entry task</p>
                  <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel(t)}</h3>
                  {t.done_when && <p className="mt-2 text-sm text-muted-foreground">Done when: {t.done_when}</p>}
                  <HowToPass guide={taskGuide(t.id)} />
                </div>
                <Button className="mt-4 w-full" disabled={busy !== null} onClick={() => claim(t.id)}>
                  {busy === t.id ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
                  Choose this task
                </Button>
              </article>
            ))}
          </div>
        </div>
      )}

      {family && entryApproved && open.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-primary/50 bg-primary/5 p-4 text-sm shadow-sm">
            <p className="font-semibold">Choose a paid task</p>
            <p className="mt-1 text-muted-foreground">Pick any that fit you. Your pay is shown on each task.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {open.map((t) => (
              <article key={t.id} className="flex flex-col justify-between rounded-2xl border border-border border-t-2 border-t-primary bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Paid task · {t.family}</p>
                  <h3 className="mt-0.5 font-semibold leading-snug">{taskLabel(t)}</h3>
                  {t.done_when && <p className="mt-2 text-sm text-muted-foreground">Done when: {t.done_when}</p>}
                  <HowToPass guide={taskGuide(t.id)} />
                  {payFor(t, step) && <p className="mt-2 text-sm text-foreground/80">{naira(payFor(t, step))}</p>}
                  {ladderRank(t.min_level) > 0 && (
                    <p className="mt-1 text-xs font-medium text-link">{t.min_level} task</p>
                  )}
                </div>
                <Button className="mt-4 w-full" disabled={busy !== null} onClick={() => claim(t.id)}>
                  {busy === t.id ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
                  Choose this task
                </Button>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default TalentTasks;
