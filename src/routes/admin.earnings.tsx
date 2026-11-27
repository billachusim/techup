import { createFileRoute } from "@tanstack/react-router";
import AdminEarnings from "@/pages/AdminEarnings";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/earnings")({
  head: () =>
    pageHead({
      title: "Admin · Talent earnings",
      description: "Talent pay totals and payout log for Tech Faculty NG.",
      path: "/admin/earnings",
      noindex: true,
    }),
  component: AdminEarnings,
});
