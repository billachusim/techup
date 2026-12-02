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
      title: "Tech Jobs in Nigeria: Full-Time Roles + Weekly Paid Tasks",
      description:
        "Full-time tech roles at Tech Faculty and partner companies across Nigeria and Africa. While you wait, earn from paid tasks with weekly pay. Free to join.",
      path: "/careers",
    }),
  component: Careers,
});
