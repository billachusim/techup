import { createFileRoute } from "@tanstack/react-router";
import Careers from "@/pages/Careers";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/careers/")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Tech Jobs & Talent Marketplace",
      description:
        "Build one talent profile and get matched to verified tech roles and business projects across Nigeria and Africa, or hire skilled African talent.",
      path: "/careers",
    }),
  component: Careers,
});
