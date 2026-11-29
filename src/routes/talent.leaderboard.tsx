import { createFileRoute } from "@tanstack/react-router";
import Leaderboard from "@/pages/Leaderboard";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/talent/leaderboard")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Talent Leaderboard: Who Is Earning on Tech Faculty",
      description:
        "See the top Tech Faculty talent this month, the ladder from Trial to Specialist, and the bonuses for 10, 25 and 50 tasks.",
      path: "/talent/leaderboard",
    }),
  component: Leaderboard,
});
