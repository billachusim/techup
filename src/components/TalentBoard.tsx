import { Suspense, useEffect, useId, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Banknote } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { talentBoardQuery } from "@/lib/talent-board.query";
import { lagosDay, payoutDayLabel, selectWorkActivity, talentLevelLabel, talentNaira, talentStripText, talentWorkingLine, talentWorkingSuffix, workNameFromSlug, workTypeLabel, type TalentPayment } from "@/lib/talent-board";

type TalentBoardProps = { variant: "full" | "filtered" | "strip"; filter?: string };
/** filter is one strict offer slug, or family:<category> for the union of that family's offers. */
const boardFrame = "mx-auto flex h-[480px] w-full max-w-2xl flex-col border-y border-border py-5 text-left sm:h-[460px]";

function Loading({ variant }: TalentBoardProps) {
  if (variant === "strip") return <div role="status" className="flex h-12 items-center justify-center border-b border-border"><span className="sr-only">Loading talent activity…</span><Skeleton className="h-4 w-64" /></div>;
  return <div role="status" className={`${boardFrame} gap-4`}>
    <span className="sr-only">Loading talent payments…</span>
    <Skeleton className="h-6 w-48" /><Skeleton className="h-20 w-full" />
    <Skeleton className="min-h-0 w-full flex-1" /><Skeleton className="h-5 w-52" />
  </div>;
}

function PaymentList({ rows, today }: { rows: TalentPayment[]; today: string }) {
  return <ul aria-label="Recent talent payments" tabIndex={0} className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain">
    {rows.map((row, i) => <li key={`${row.payoutDate}-${i}`} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm">
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold">{row.firstName}</span>
        {row.level && <span data-talent-level={row.level} className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-link">{row.level === "Contractor" ? talentLevelLabel(row.level) : row.level}</span>}
        <span aria-hidden="true" className="text-muted-foreground">–</span><span className="text-muted-foreground">{row.taskCount} {row.taskCount === 1 ? "task" : "tasks"}</span>
        <span aria-hidden="true" className="text-muted-foreground">–</span><span className="text-muted-foreground">{row.taskType}{row.additionalTaskTypes > 0 && <> +{row.additionalTaskTypes} more</>}</span>
        {row.hasRevenue && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-link">Revenue</span>}
      </span>
      <span className="flex flex-col items-end gap-0.5 sm:flex-row sm:items-center sm:gap-2">
        <span className="whitespace-nowrap font-semibold tabular-nums">{talentNaira(row.amount)}</span>
        <span className="whitespace-nowrap text-xs text-muted-foreground">{payoutDayLabel(row.payoutDate, today)}</span>
      </span>
    </li>)}
  </ul>;
}

function Board({ variant, filter }: TalentBoardProps) {
  const { data } = useSuspenseQuery(talentBoardQuery);
  const headingId = useId();
  const [index, setIndex] = useState(0);
  const selected = selectWorkActivity(data, filter);
  const isFiltered = variant === "filtered";
  const emptyWork = isFiltered && Boolean(filter) && !selected.matched;
  useEffect(() => {
    if (variant !== "strip" && !emptyWork) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      if (timer) clearInterval(timer);
      if (!motion.matches && data.latestRows.length > 1) timer = setInterval(() => setIndex((i) => (i + 1) % data.latestRows.length), 4000);
    };
    update();
    motion.addEventListener("change", update);
    return () => { if (timer) clearInterval(timer); motion.removeEventListener("change", update); };
  }, [variant, emptyWork, data.latestRows.length]);

  if (variant === "strip") {
    const row = data.latestRows[index % data.latestRows.length];
    if (!row) return null;
    const text = talentStripText(row);
    const suffix = text.slice(text.indexOf(" just earned"));
    return <div data-talent-board="strip" className="border-b border-border bg-primary/5">
      <Link to="/talent" aria-label="See talents getting paid" title={text} className="mx-auto flex h-12 max-w-6xl items-center justify-center gap-2 px-4 text-xs text-link sm:px-6 sm:text-sm">
        <Banknote size={16} className="hidden shrink-0 sm:block" />
        <span key={`${index}-${row.payoutDate}`} className="min-w-0 truncate motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700">
          <span className="font-semibold">{row.firstName}</span>{row.level && <>, <span data-talent-level={row.level} className="rounded border border-border bg-muted px-1 py-0.5 text-[10px] font-semibold text-link">{talentLevelLabel(row.level)}</span>,</>}{suffix}
        </span><ArrowUpRight size={14} className="shrink-0" />
      </Link>
    </div>;
  }

  const rows = isFiltered ? selected.rows : data.rows;
  if (!rows.length && !isFiltered) return null;
  const title = "Recent payouts";
  const workingNow = isFiltered ? selected.workingNow : data.workingNow;
  const activeTasks = isFiltered ? selected.activeTasks : data.activeTasks;
  const workSuffix = isFiltered && filter
    ? talentWorkingSuffix(workingNow, activeTasks, filter.startsWith("family:")
      ? [workNameFromSlug(filter)]
      : [workNameFromSlug(filter), selected.workType ? workTypeLabel(selected.workType) : null])
    : null;
  const workingLine = talentWorkingLine(workingNow, activeTasks, workSuffix);
  const updatedDay = data.lastUpdated ? lagosDay(new Date(data.lastUpdated)) : null;
  if (emptyWork) {
    const siteRows = data.latestRows.length ? data.latestRows : data.recentRows;
    const row = siteRows[index % siteRows.length];
    return <section aria-labelledby={headingId} data-talent-board="filtered" data-talent-empty-work className={`${boardFrame} justify-center gap-4`}>
      <h2 id={headingId} className="text-lg font-bold">Activity on this type of work</h2>
      {workingLine && <p className="truncate text-xs font-medium text-link" title={workingLine}>{workingLine}</p>}
      {row && <div className="border-y border-border bg-primary/5 py-3">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Across Tech Faculty</p>
        <Link to="/talent" title={talentStripText(row)} className="flex min-h-8 items-center gap-2 text-sm text-link">
          <Banknote size={16} className="shrink-0" /><span key={index} className="min-w-0 truncate motion-safe:animate-in motion-safe:fade-in">{talentStripText(row)}</span><ArrowUpRight size={14} className="shrink-0" />
        </Link>
      </div>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link to="/talent" className="inline-flex min-h-8 items-center gap-1 font-semibold text-link hover:text-link-hover">Be the first talent paid for this work <ArrowUpRight size={14} /></Link>
        <Link to="/talent" className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-link hover:text-link-hover">See all talents <ArrowUpRight size={14} /></Link>
      </div>
    </section>;
  }
  return <section aria-labelledby={headingId} data-talent-board={variant} className={boardFrame}>
    <h2 id={headingId} className="text-lg font-bold leading-snug">{title}</h2>
    <div className="my-3 flex shrink-0 items-center gap-3 rounded-lg bg-primary/10 px-4 py-3">
      {isFiltered ? <div className="grid w-full grid-cols-2 gap-3">
        <div><p className="text-xs text-muted-foreground">Talents paid · last 30 days</p><p className="mt-1 text-xl font-bold tabular-nums text-link">{selected.peoplePaid}</p></div>
        <div><p className="text-xs text-muted-foreground">Total earned · last 30 days</p><p className="mt-1 break-all text-xl font-bold tabular-nums text-link">{talentNaira(selected.totalEarned)}</p></div>
      </div> : <><Banknote size={24} className="shrink-0 text-link" /><div><p className="text-xs font-medium text-muted-foreground">{data.cycleTotal > 0 ? "Being paid to talents this Friday" : "Paid to talents this week"}</p><p className="text-2xl font-bold tabular-nums text-link">{talentNaira(data.cycleTotal > 0 ? data.cycleTotal : data.weeklyTotal)}</p>{data.cycleTotal > 0 && <p className="text-xs text-muted-foreground">{new Date(`${data.cycleFriday}T12:00:00Z`).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" })}</p>}</div></>}
    </div>
    {isFiltered && !filter && <p className="mb-2 shrink-0 text-xs text-muted-foreground">{talentNaira(data.cycleTotal > 0 ? data.cycleTotal : data.weeklyTotal)} {data.cycleTotal > 0 ? "being paid to talents this Friday" : "paid to talents this week"}</p>}
    <div className="mb-2 min-h-5 shrink-0 truncate text-xs font-medium text-link" title={workingLine ?? undefined}>{workingLine}</div>
    {rows.length ? <PaymentList rows={rows} today={data.today} /> : <p className="flex flex-1 items-center text-sm text-muted-foreground">Recent payments will appear here.</p>}
    <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
      <p className="text-muted-foreground">Updated twice daily{updatedDay && <> · Last updated {payoutDayLabel(updatedDay, data.today)}</>}</p>
      {isFiltered ? <Link to="/talent" className="inline-flex min-h-8 items-center gap-1 font-semibold text-link hover:text-link-hover">See all talents <ArrowUpRight size={14} /></Link>
        : <Link to="/leaderboard" className="inline-flex min-h-8 items-center gap-1 font-semibold text-link hover:text-link-hover">See the leaderboard <ArrowUpRight size={14} /></Link>}
    </div>
  </section>;
}

/** One source and fixed-size loading states for the three public board variants. */
export default function TalentBoard(props: TalentBoardProps) {
  return <Suspense fallback={<Loading {...props} />}><Board {...props} /></Suspense>;
}
