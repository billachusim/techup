import { Link } from "@/lib/router-compat";
import { LEADERBOARD_STATS, LEADERBOARD_UPDATED } from "@/data/talent-leaderboard";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" });

/**
 * Real proof numbers only (Bill, 27 Nov 2026): talent task pay actually paid this month
 * (from the Finance Master, refreshed weekly with the leaderboard) and learners trained.
 * Never inflate: these come from the same data as /talent/leaderboard.
 */
const ProofStrip = ({ compact = false }: { compact?: boolean }) => {
  const items = [
    { value: naira(LEADERBOARD_STATS.totalPaidNGN), label: `paid to talent for tasks in ${LEADERBOARD_STATS.month}` },
    { value: String(LEADERBOARD_STATS.talentsPaid), label: "talents paid this month" },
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
          Real payouts, updated weekly ({day(LEADERBOARD_UPDATED)}).{" "}
          <Link to="/talent/leaderboard" className="text-link hover:underline">See who got paid</Link>
        </p>
      </div>
    </section>
  );
};

export default ProofStrip;
