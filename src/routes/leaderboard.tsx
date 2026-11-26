import { createFileRoute, redirect } from "@tanstack/react-router";

// Short link: /leaderboard opens the Talent leaderboard.
export const Route = createFileRoute("/leaderboard")({
  beforeLoad: () => {
    throw redirect({ to: "/talent/leaderboard", replace: true });
  },
});
