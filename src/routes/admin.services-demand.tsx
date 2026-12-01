import { createFileRoute } from "@tanstack/react-router";
import AdminServicesDemand from "@/pages/AdminServicesDemand";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/services-demand")({
  head: () => pageHead({ title: "Services demand", description: "Admin: orders per service.", path: "/admin/services-demand", noindex: true }),
  component: AdminServicesDemand,
});
