import { createFileRoute } from "@tanstack/react-router";
import Hire from "@/pages/Hire";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/hire")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Hire Vetted Tech Talent in Nigeria",
      description:
        "Tell us what your business needs and we match you with vetted Nigerian tech talent — developers, data analysts, designers, marketers and support — remote or on-site.",
      path: "/hire",
    }),
  component: Hire,
});
