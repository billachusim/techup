import { createFileRoute } from "@tanstack/react-router";

// TF Work as a Claude connector (MCP). The desk key is the last part of the address; see work-mcp.server.
const run = async ({
  request,
  params,
}: {
  request: Request;
  params: { _splat?: string };
}) => {
  const { handleWorkMcp } = await import("@/lib/work-mcp.server");
  return handleWorkMcp(request, params._splat ?? "");
};

export const Route = createFileRoute("/api/public/work-mcp/$")({
  server: { handlers: { GET: run, POST: run, DELETE: run, OPTIONS: run } },
});
