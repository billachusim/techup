import { createFileRoute } from "@tanstack/react-router";
import AdminClassReminders from "@/pages/AdminClassReminders";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/class-reminders")({
  head: () =>
    pageHead({
      title: "Admin · Class Reminders",
      description: "Today's class reminders, ready to send on WhatsApp from the official number.",
      path: "/admin/class-reminders",
      noindex: true,
    }),
  component: AdminClassReminders,
});
