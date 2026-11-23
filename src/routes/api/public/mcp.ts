import { createFileRoute } from "@tanstack/react-router";

// Branded address for the public, read-only MCP server. Forwards to one fixed
// backend function; only MCP protocol headers pass through, never cookies.
const UPSTREAM = "https://flxwtwzjslufglpwfjdx.supabase.co/functions/v1/mcp";
const PASS_REQUEST = ["content-type", "accept", "mcp-session-id", "mcp-protocol-version", "last-event-id"];
const PASS_RESPONSE = ["content-type", "cache-control", "mcp-session-id", "mcp-protocol-version"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version",
};

async function forward(request: Request): Promise<Response> {
  const headers = new Headers();
  for (const name of PASS_REQUEST) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const hasBody = request.method === "POST";
  const upstream = await fetch(UPSTREAM, {
    method: request.method,
    headers,
    body: hasBody ? await request.text() : undefined,
  });
  const out = new Headers(CORS);
  for (const name of PASS_RESPONSE) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export const Route = createFileRoute("/api/public/mcp")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => forward(request),
      POST: async ({ request }) => forward(request),
      DELETE: async ({ request }) => forward(request),
    },
  },
});
