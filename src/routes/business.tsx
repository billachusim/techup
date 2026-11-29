import { createFileRoute } from "@tanstack/react-router";
import Business from "@/pages/Business";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/business")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Register Your Business Free",
      description:
        "Register your Nigerian business free in 2 minutes. Get matched to affordable services: flyers, videos, Google listing, websites, WhatsApp replies, staff and more.",
      path: "/business",
    }),
  component: Business,
});
