import { createFileRoute } from "@tanstack/react-router";

// TF Work desk API (REST). Auth with a desk key in x-work-api-key; see work-api.server.
const run = async ({
  request,
  params,
}: {
  request: Request;
  params: { _splat?: string };
}) => {
  const { handleWorkApi } = await import("@/lib/work-api.server");
  return handleWorkApi(request, params._splat ?? "");
};

export const Route = createFileRoute("/api/public/work-api/$")({
  server: { handlers: { GET: run, POST: run } },
});
