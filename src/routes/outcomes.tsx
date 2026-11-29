import { createFileRoute } from "@tanstack/react-router";
import Outcomes from "@/pages/Outcomes";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/outcomes")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Student Outcomes - Tech Faculty NG | How We Count",
      description:
        "How Tech Faculty NG counts its 6,000+ students trained and 75% employed within six months, with live Talent Pool numbers, Google reviews and certificate checks.",
      path: "/outcomes",
      ogTitle: "6,000+ trained, 75% employed: how we count",
    }),
  component: Outcomes,
});
