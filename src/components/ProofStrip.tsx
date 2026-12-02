import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { talentBoardQuery } from "@/lib/talent-board.query";
import { talentNaira } from "@/lib/talent-board";

const count = (n: number | null | undefined) => (typeof n === "number" ? n.toLocaleString("en-NG") : "—");

/**
 * Four proof boxes (founder, 2 Dec 2026): the original 2×2 white cards with green numbers,
 * all live from the shared Talent board query. No learners card here (it is in the hero),
 * no separate counters strip, no hand-updated counts.
 */
const ProofStrip = ({ compact = false }: { compact?: boolean }) => {
  const { data } = useQuery(talentBoardQuery);
  const approved = data?.approvedThisWeek;
  const items = [
    { label: "total paid to talents", value: data ? talentNaira(data.allTimeTotal) : "—" },
    { label: "talents paid so far", value: count(data?.allTimePeople) },
    { label: "active talents", value: count(data?.workingNow) },
    // The approval count is hidden when a payment this week hides approval dates; tasks in progress stand in.
    typeof approved === "number" && approved > 0
      ? { label: "tasks approved this week", value: count(approved) }
      : { label: "tasks in progress now", value: count(data?.activeTasks) },
  ];
  return (
    <section className={compact ? "" : "px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"} aria-label="Proof in numbers">
      <div className={compact ? "" : "mx-auto w-full max-w-5xl"}>
        <div data-talent-trust-counters className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {items.map((i) => (
            <div key={i.label} className="flex h-full flex-col justify-center rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
              <p className="text-xl font-bold tabular-nums text-link sm:text-2xl">{i.value}</p>
              <p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">{i.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          Live figures, updated twice daily.{" "}
          <Link to="/talent/leaderboard" className="text-link hover:underline">See who got paid</Link>
        </p>
      </div>
    </section>
  );
};

export default ProofStrip;
