import { Trophy } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";

/** Small "see the Talent leaderboard" link used wherever we talk about work and earning. */
const LeaderboardLink = ({ className, label = "See the Talent leaderboard: who is working and getting paid" }: { className?: string; label?: string }) => (
  <Link
    to="/careers#leaderboard"
    className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline", className)}
  >
    <Trophy size={15} aria-hidden="true" /> {label}
  </Link>
);

export default LeaderboardLink;
