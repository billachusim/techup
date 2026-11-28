import { createFileRoute } from "@tanstack/react-router";
import TalentRoleDetail from "@/pages/TalentRoleDetail";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/talent/roles/$slug")({
  loader: async ({ params }) => {
    try {
      const { fetchRoleBySlug } = await import("@/lib/talent");
      const role = await fetchRoleBySlug(params.slug);
      if (!role) return null;
      return {
        title: `${role.title} at ${role.company}`,
        description: role.summary.slice(0, 158),
      };
    } catch {
      // A failed lookup isn't a missing page: keep the generic, indexable head.
      return undefined;
    }
  },
  head: ({ loaderData, params }) =>
    pageHead({
      title: loaderData?.title ?? "Open Role",
      description:
        loaderData?.description ??
        "View this open role on the Tech Faculty talent marketplace.",
      path: `/talent/roles/${params.slug}`,
      ogCategory: "Open role · Apply with your talent profile",
      type: "article",
      noindex: loaderData === null,
    }),
  component: TalentRoleDetail,
});
