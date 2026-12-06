import { createFileRoute } from "@tanstack/react-router";
import SideHustles from "@/pages/SideHustles";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/side-hustles/$slug")({
  loader: async ({ params, context }) => {
    await context.queryClient.ensureQueryData(talentBoardQuery);
    const { getService, CONTRACTOR_WEEKLY, CONTRACTOR_MONTHLY } = await import("@/data/services");
    const { naira } = await import("@/lib/fees");
    const s = getService(params.slug);
    return s ? { title: s.hustleTitle, pay: naira(CONTRACTOR_WEEKLY), month: naira(CONTRACTOR_MONTHLY) } : null;
  },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: ({ loaderData, params }) =>
    pageHead({
      title: loaderData
        ? `${loaderData.title} Side Hustle in Nigeria, Pay per Task`
        : "Side Hustle Not Found",
      description: loaderData
        ? `Work as a ${loaderData.title} from Nigeria. Pay per task, paid out weekly: about ${loaderData.pay} a week (${loaderData.month} a month) as a Contractor, more as Pro or Expert. 50 openings. Join the Tech Faculty talent pool to start.`
        : "This side hustle is not available.",
      path: `/side-hustles/${params.slug}`,
      ogTitle: loaderData ? `${loaderData.title}: earn about ${loaderData.month} a month` : undefined,
      ogSubtitle: loaderData
        ? "Work from anywhere in Nigeria. Pay per task, paid out weekly. Grow to Pro and Expert for higher pay."
        : undefined,
      noindex: !loaderData,
    }),
  component: SideHustles,
});
