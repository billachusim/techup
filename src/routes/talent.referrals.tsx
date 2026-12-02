import { createFileRoute } from "@tanstack/react-router";
import TalentReferrals from "@/pages/TalentReferrals";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/talent/referrals")({
  head: () =>
    pageHead({
      title: "My Referrals",
      description: "Invite friends to join Tech Faculty as talent and earn N500 when each one gets their first paid task approved.",
      path: "/talent/referrals",
      ogTitle: "Invite friends to Tech Faculty and earn ₦1,000",
      ogSubtitle: "Earn ₦500 for every talent you invite whose first paid task is approved.",
      noindex: true,
    }),
  component: TalentReferrals,
});
