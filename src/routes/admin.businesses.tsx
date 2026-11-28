import { createFileRoute, redirect } from "@tanstack/react-router";

// Businesses lives as a tab inside Admin > Jobs; this short address takes HR straight there (28 Nov 2026).
export const Route = createFileRoute("/admin/businesses")({
  beforeLoad: () => {
    throw redirect({ href: "/admin/talent?tab=businesses", replace: true });
  },
});
