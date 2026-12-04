import { createFileRoute } from "@tanstack/react-router";
import AdminPayouts from "@/pages/AdminPayouts";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/payouts")({
  head: () =>
    pageHead({
      title: "Admin · Payouts",
      description: "The locked Friday talent payout run and its checks.",
      path: "/admin/payouts",
      noindex: true,
    }),
  component: AdminPayouts,
});
