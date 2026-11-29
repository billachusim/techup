import { createFileRoute } from "@tanstack/react-router";
import BusinessPartnerships from "@/pages/BusinessPartnerships";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/business-partnerships")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Staff Training Packages for Businesses",
      description:
        "Staff training packages for Nigerian businesses: AI for teams, digital skills, data and reporting, cybersecurity awareness. Request a quote from Tech Faculty NG, licensed by FMSTI through NBTI.",
      path: "/business-partnerships",
    }),
  component: BusinessPartnerships,
});
