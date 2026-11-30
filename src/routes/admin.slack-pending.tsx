import { createFileRoute } from "@tanstack/react-router";
import AdminSlackPending from "@/pages/AdminSlackPending";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/slack-pending")({
  head: () => pageHead({ title: "Not in Slack yet", description: "Admin: sign-ups not in Slack yet.", path: "/admin/slack-pending", noindex: true }),
  component: AdminSlackPending,
});
