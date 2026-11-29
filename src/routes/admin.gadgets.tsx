import { createFileRoute } from "@tanstack/react-router";
import AdminGadgets from "@/pages/AdminGadgets";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/gadgets")({
  head: () =>
    pageHead({ title: "Gadget prices", description: "Admin: add and update checked gadget prices.", path: "/admin/gadgets", noindex: true }),
  component: AdminGadgets,
});
