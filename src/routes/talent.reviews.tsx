import { createFileRoute } from "@tanstack/react-router";
import TalentReviews from "@/pages/TalentReviews";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/talent/reviews")({
  head: () =>
    pageHead({
      title: "Reviews",
      description: "Review and grade Tech Faculty talents' work.",
      path: "/talent/reviews",
      ogTitle: "Tech Faculty Reviews",
      noindex: true,
    }),
  component: TalentReviews,
});
