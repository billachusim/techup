import { Link } from "@/lib/router-compat";
import { LEADERBOARD_STATS, LEADERBOARD_UPDATED } from "@/data/talent-leaderboard";
import { useQuery } from "@tanstack/react-query";
import { talentBoardQuery } from "@/lib/talent-board.query";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" });

/**
 * Earnings and people totals share the live Talent board query; leaderboard task counts stay unchanged.
 */
const ProofStrip = ({ compact = false }: { compact?: boolean }) => {
  const { data } = useQuery(talentBoardQuery);
  const items = [
    { value: data ? naira(data.allTimeTotal) : "—", label: "earned by talents for tasks so far" },
    { value: data ? String(data.allTimePeople) : "—", label: "talents earned so far" },
    { value: String(LEADERBOARD_STATS.tasksCompleted), label: "paid tasks done this month" },
    { value: "6,000+", label: "learners trained since 2022" },
  ];
  return (
    <section className={compact ? "" : "px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"} aria-label="Proof in numbers">
      <div className={compact ? "" : "mx-auto w-full max-w-5xl"}>
        <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {items.map((i) => (
            <div key={i.label} className="flex h-full flex-col justify-center rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
              <p className="text-xl font-bold sm:text-2xl">{i.value}</p>
              <p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">{i.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          Earnings updated twice daily. Task count updated {day(LEADERBOARD_UPDATED)}.{" "}
          <Link to="/talent/leaderboard" className="text-link hover:underline">See who got paid</Link>
        </p>
      </div>
    </section>
  );
};

export default ProofStrip;
