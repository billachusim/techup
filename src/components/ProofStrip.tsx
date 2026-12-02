import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { talentBoardQuery } from "@/lib/talent-board.query";
import { talentNaira } from "@/lib/talent-board";

/**
 * One proof block (founder, 2 Dec 2026): live green numbers from the shared Talent board
 * query, no duplicated totals and no hand-updated counts. Zero or unknown figures are hidden.
 */
const ProofStrip = ({ compact = false }: { compact?: boolean }) => {
  const { data } = useQuery(talentBoardQuery);
  const live = [
    { key: "paid", label: "Total paid to talents", value: data?.allTimeTotal ?? null, naira: true },
    { key: "people", label: "Talents paid so far", value: data?.allTimePeople ?? null },
    { key: "active", label: "Active talents", value: data?.workingNow ?? null },
    { key: "approved", label: "Tasks approved this week", value: data?.approvedThisWeek ?? null },
  ].filter((i) => typeof i.value === "number" && i.value > 0);
  // Learners count lives in the hero and before enrolment (founder, 2 Dec 2026), not here.
  const items = live.map((i) => ({ key: i.key, label: i.label, value: i.naira ? talentNaira(i.value as number) : (i.value as number).toLocaleString("en-NG") }));
  if (!items.length) return null;
  return (
    <section className={compact ? "" : "px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"} aria-label="Proof in numbers">
      <div className={compact ? "" : "mx-auto w-full max-w-5xl"}>
        <dl data-talent-trust-counters className="flex flex-wrap justify-center gap-x-8 gap-y-5 py-2">
          {items.map((i) => (
            <div key={i.key} className="min-w-[8rem] text-center">
              <dt className="text-xs text-muted-foreground">{i.label}</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-link sm:text-3xl">{i.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          Live figures, updated twice daily.{" "}
          <Link to="/talent/leaderboard" className="text-link hover:underline">See who got paid</Link>
        </p>
      </div>
    </section>
  );
};

export default ProofStrip;
