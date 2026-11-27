import { createFileRoute, redirect } from "@tanstack/react-router";

// Earnings now lives as a tab inside Admin > Jobs (Bill, 27 Nov 2026).
export const Route = createFileRoute("/admin/earnings")({
  beforeLoad: () => {
    throw redirect({ href: "/admin/talent?tab=earnings", replace: true });
  },
});
