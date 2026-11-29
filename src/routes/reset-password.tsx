import { createFileRoute } from "@tanstack/react-router";
import ResetPassword from "@/pages/ResetPassword";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead({
      title: "Reset Password",
      description: "Set a new password for your Tech Faculty account using the secure link we emailed you.",
      path: "/reset-password",
      ogTitle: "Reset your Tech Faculty password",
      noindex: true,
    }),
  component: ResetPassword,
});
