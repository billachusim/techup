import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, Loader2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { SLACK_LINK } from "@/data/coursePrograms";

// The RPC comes from a migration that generated types may not include yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Progress = { step: string; in_slack: boolean; entry_approved: boolean; approved_pay: number; terms_at: string | null };

const TARGET = 20000;
const fmt = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

/** Contractor terms shown before a talent accepts (Bill's ladder rules, 3 Dec 2026). */
export const CONTRACTOR_TERMS = [
  "You work with Tech Faculty as an independent contractor, paid a flat amount for each verified result. This is not employment.",
  "Contractor pay is ₦5,000 to ₦10,000 per task, up to ₦20,000 a week, paid on Fridays after approval.",
  "Every task is reviewed. Your work must be your own, honest and in your own voice. Each task allows up to 3 redos.",
  "You stay on Tech Faculty Work: tasks, updates and reviews come there.",
  "Client details stay private: never share a client's name, files or contacts outside Tech Faculty.",
  "We never charge you to join or to withdraw your pay.",
  "Copied, fake or repeatedly poor work can move you back to Trial or end the arrangement.",
  "Next level: Pro, up to ₦50,000 a week, for Contractors with steady approved work.",
];

/**
 * Trial -> Contractor on autopilot (Bill, 3 Dec 2026): free entry task approved, in Tech Faculty Work, and
 * ₦20,000 of task pay approved. When all three are done the talent reads and accepts the
 * Contractor terms here and moves up at once; HR no longer has to promote by hand.
 */
const ContractorPath = () => {
  const { toast } = useToast();
  const [p, setP] = useState<Progress | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await db.rpc("my_contractor_progress");
    if (data) setP({ ...(data as Progress), approved_pay: Number((data as Progress).approved_pay) || 0 });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (!p || p.step.toLowerCase() !== "trial") return null;

  const pay = Math.min(p.approved_pay, TARGET);
  const ready = p.entry_approved && p.in_slack && p.approved_pay >= TARGET;
  const steps = [
    { done: p.entry_approved, label: "Free entry task approved" },
    { done: p.in_slack, label: "Signed in to Tech Faculty Work", action: !p.in_slack ? { href: SLACK_LINK, text: "Open Tech Faculty Work" } : null },
    { done: p.approved_pay >= TARGET, label: `${fmt(p.approved_pay)} of ${fmt(TARGET)} task pay approved` },
  ];

  const accept = async () => {
    setBusy(true);
    const { error } = await db.rpc("accept_contractor_terms");
    setBusy(false);
    if (error) {
      toast({ title: "Not yet", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "You are a Contractor now", description: "Contractor tasks and pay are open for you. Refresh to see them." });
    setTimeout(() => window.location.reload(), 1200);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm" aria-label="Your path to Contractor">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Trophy size={18} className="text-primary" /> Your path to Contractor
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Contractor pays ₦5,000 to ₦10,000 per task, up to ₦20,000 a week. After that comes Pro, up to ₦50,000 a week.</p>
      <ul className="mt-3 space-y-2 text-sm">
        {steps.map((s) => (
          <li key={s.label} className="flex flex-wrap items-center gap-2">
            {s.done ? <CheckCircle2 size={16} className="shrink-0 text-primary" /> : <Circle size={16} className="shrink-0 text-muted-foreground/60" />}
            <span className={s.done ? "font-medium" : "text-muted-foreground"}>{s.label}</span>
            {s.action && (
              <a href={s.action.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-link hover:underline">
                {s.action.text}
              </a>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={TARGET} aria-valuenow={pay} aria-label="Approved task pay towards Contractor">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(pay / TARGET) * 100}%` }} />
      </div>
      {ready && (
        <div className="mt-4">
          {!open ? (
            <Button className="min-h-11" onClick={() => setOpen(true)}>Read the Contractor terms</Button>
          ) : (
            <div className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4 text-sm">
              <p className="font-semibold">Contractor terms</p>
              <ol className="list-decimal space-y-1.5 pl-5 text-muted-foreground">
                {CONTRACTOR_TERMS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <Button className="min-h-11" disabled={busy} onClick={accept}>
                {busy && <Loader2 size={14} className="mr-2 animate-spin" />}I accept, make me a Contractor
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default ContractorPath;
