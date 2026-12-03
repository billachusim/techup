import { createFileRoute } from "@tanstack/react-router";
import SideHustles from "@/pages/SideHustles";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/side-hustles/")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Pay-per-Task Side Hustles in Nigeria, Paid Weekly",
      description:
        "Start with small paid tasks for real businesses (up to ₦5,000 a week), then earn ₦5,000 to ₦10,000 per task as a Contractor: video editing, social media, flyers, app testing, data entry and more. Paid weekly.",
      path: "/side-hustles",
      ogTitle: "Paid side hustles for Nigerians, paid weekly",
      ogSubtitle:
        "Video editing, social media, flyers, app testing, data entry and more. Start with small paid tasks for real businesses.",
    }),
  component: SideHustles,
});
