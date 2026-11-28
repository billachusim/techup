import { createFileRoute } from "@tanstack/react-router";
import SideHustles from "@/pages/SideHustles";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/side-hustles/")({
  head: () =>
    pageHead({
      title: "Pay-per-Task Side Hustles in Nigeria, Paid Weekly",
      description:
        "Start with small paid tasks for real businesses (up to ₦5,000 a week), then earn ₦5,000 to ₦10,000 per task as a Contractor: video editing, social media, flyers, app testing, data entry and more. Paid weekly.",
      path: "/side-hustles",
      ogTitle: "Earn ₦5,000 to ₦10,000 per task, paid weekly",
      ogSubtitle:
        "Video editing, social media, flyers, app testing, data entry and more. Start with small paid tasks for real businesses.",
    }),
  component: SideHustles,
});
