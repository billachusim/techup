import { Suspense, useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Banknote } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { taskersBoardQuery } from "@/lib/taskers-board.query";
import { taskerNaira } from "@/lib/taskers-board";

function ProofLine() {
  const { data } = useSuspenseQuery(taskersBoardQuery);
  const rows = [...data.rows].sort((a, b) => b.payoutDate.localeCompare(a.payoutDate)).slice(0, 8);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      if (timer) clearInterval(timer);
      if (!motion.matches && rows.length > 1) timer = setInterval(() => setIndex((i) => (i + 1) % rows.length), 4000);
    };
    update();
    motion.addEventListener("change", update);
    return () => { if (timer) clearInterval(timer); motion.removeEventListener("change", update); };
  }, [rows.length]);
  const row = rows[index % rows.length];
  if (!row) return null;
  const activity = row.taskType.toLowerCase();
  const article = ["App testing", "Business sign-ups", "Sales", "Client work"].includes(row.taskType) ? "" : /^[aeiou]/i.test(activity) ? "an " : "a ";
  return <div className="border-b border-border bg-primary/5">
    <Link to="/talent" aria-label="See taskers getting paid" className="mx-auto flex h-20 max-w-6xl items-center justify-center gap-2 px-4 text-center text-sm text-link sm:h-14">
      <Banknote size={18} className="shrink-0" />
      <span key={`${index}-${row.payoutDate}`} className="max-w-lg motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700">
        <span className="font-semibold">{row.firstName}</span> just earned <span className="font-semibold tabular-nums">{taskerNaira(row.amount)}</span> for {article}{activity}
      </span><ArrowUpRight size={14} className="shrink-0" />
    </Link>
  </div>;
}

export default function TaskersProofLine() {
  return <Suspense fallback={<div className="flex h-20 items-center justify-center border-b border-border sm:h-14"><Skeleton className="h-5 w-64" /></div>}><ProofLine /></Suspense>;
}