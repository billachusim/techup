import { createFileRoute } from "@tanstack/react-router";
import TalentEarnings from "@/pages/TalentEarnings";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/talent/earnings")({
  head: () =>
    pageHead({
      title: "My Earnings",
      description: "See what you have earned on Tech Faculty tasks, what is approved for Friday and what has been paid.",
      path: "/talent/earnings",
      ogTitle: "Your Tech Faculty earnings",
      noindex: true,
    }),
  component: TalentEarnings,
});
