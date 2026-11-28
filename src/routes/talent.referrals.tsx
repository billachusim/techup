import { createFileRoute } from "@tanstack/react-router";
import TalentReferrals from "@/pages/TalentReferrals";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/talent/referrals")({
  head: () =>
    pageHead({
      title: "My Referrals",
      description: "Invite friends to join Tech Faculty as talent and earn N1,000 for every 10 real signups.",
      path: "/talent/referrals",
      ogTitle: "Invite friends to Tech Faculty and earn ₦1,000",
      ogSubtitle: "Earn ₦1,000 for every 10 real signups to the Tech Faculty talent pool.",
      noindex: true,
    }),
  component: TalentReferrals,
});
