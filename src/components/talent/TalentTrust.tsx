import { Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Banknote, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { talentBoardQuery } from "@/lib/talent-board.query";
import { TALENT_FIRST_PAY, TALENT_NO_FEES, TALENT_PHONE_START, taskSubmissionUrl } from "@/lib/talent-trust";

export function TalentNoFees() {
  return <p className="flex items-start justify-center gap-2 text-sm leading-relaxed text-muted-foreground"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-link" /><span>{TALENT_NO_FEES}</span></p>;
}

export function TalentFirstPay() {
  return <div className="mt-4 flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/10 p-4 text-left"><Banknote size={22} className="mt-0.5 shrink-0 text-link" /><p className="text-sm font-medium leading-relaxed">{TALENT_FIRST_PAY}</p></div>;
}

function PhoneTasks() {
  const { data } = useSuspenseQuery(talentBoardQuery);
  return <div className="mt-6 grid gap-4 sm:grid-cols-3">
    {data.starterTasks.length ? data.starterTasks.map((task) => <article key={task.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
      <span className="text-xs font-semibold text-link">Free entry · {task.id}</span>
      <h3 className="mt-2 break-words text-base font-semibold leading-snug">{task.title}</h3>
      {task.done_when && <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">Done when: {task.done_when}</p>}
      <div className="mt-auto pt-5"><Button asChild className="min-h-11 w-full gap-2 px-2 text-xs"><a href={taskSubmissionUrl(task)} target="_blank" rel="nofollow noopener noreferrer"><MessageCircle size={16} className="shrink-0" />Submit on WhatsApp</a></Button></div>
    </article>) : <p className="text-sm text-muted-foreground sm:col-span-3">Starter tasks are temporarily unavailable. Please check back shortly.</p>}
  </div>;
}

export function TalentPhoneStart() {
  return <section aria-labelledby="phone-start-title" className="text-left">
    <div className="flex items-center gap-3"><Smartphone size={24} className="shrink-0 text-link" /><h2 id="phone-start-title" className="text-2xl font-bold">Start now from your phone</h2></div>
    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{TALENT_PHONE_START}</p>
    <Suspense fallback={<div className="mt-6 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-64 w-full rounded-lg" />)}</div>}><PhoneTasks /></Suspense>
  </section>;
}