import { Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Banknote } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { taskersBoardQuery } from "@/lib/taskers-board.query";
import { isRevenueTask, payoutDayLabel, taskerNaira } from "@/lib/taskers-board";

function BoardSkeleton() {
  return <div role="status" className="mx-auto mt-8 h-[460px] max-w-2xl space-y-4 border-y border-border py-5 text-left">
    <span className="sr-only">Loading tasker payments…</span>
    <Skeleton className="h-6 w-48" /><Skeleton className="h-20 w-full" />
    <Skeleton className="h-[264px] w-full" /><Skeleton className="h-5 w-52" />
  </div>;
}

function Board() {
  const { data } = useSuspenseQuery(taskersBoardQuery);
  if (!data.rows.length) return null;
  const updatedDay = data.lastUpdated ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(data.lastUpdated)) : null;
  return <section aria-labelledby="taskers-heading" className="mx-auto mt-8 flex h-[460px] max-w-2xl flex-col border-y border-border py-5 text-left">
    <h2 id="taskers-heading" className="text-lg font-bold">Taskers getting paid</h2>
    <div className="my-3 flex shrink-0 items-center gap-3 rounded-lg bg-primary/10 px-4 py-3">
      <Banknote size={24} className="shrink-0 text-link" />
      <div><p className="text-xs font-medium text-muted-foreground">Paid to taskers this week</p>
        <p className="text-2xl font-bold tabular-nums text-link">{taskerNaira(data.weeklyTotal)}</p></div>
    </div>
    <ul aria-label="Recent tasker payments" tabIndex={0} className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain">
      {data.rows.map((row, i) => <li key={`${row.payoutDate}-${i}`} className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 py-2 text-sm">
        <span className="font-semibold">{row.firstName}</span><span aria-hidden="true" className="text-muted-foreground">–</span>
        <span className="text-muted-foreground">{row.taskType}</span>
        {isRevenueTask(null, row.taskType) && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-link">Revenue</span>}
        <span className="ml-auto whitespace-nowrap font-semibold tabular-nums">{taskerNaira(row.amount)}</span>
        <span className="whitespace-nowrap text-xs text-muted-foreground">– {payoutDayLabel(row.payoutDate, data.today)}</span>
      </li>)}
    </ul>
    <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
      <p className="text-muted-foreground">Updated twice daily{updatedDay && <> · Last updated {payoutDayLabel(updatedDay, data.today)}</>}</p>
      <Link to="/leaderboard" className="inline-flex min-h-8 items-center gap-1 font-semibold text-link hover:text-link-hover">See the leaderboard <ArrowUpRight size={14} /></Link>
    </div>
  </section>;
}

export default function TaskersBoard() {
  return <Suspense fallback={<BoardSkeleton />}><Board /></Suspense>;
}