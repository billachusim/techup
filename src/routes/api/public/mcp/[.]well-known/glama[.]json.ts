import { createFileRoute } from "@tanstack/react-router";

// Glama directory ownership claim for the public MCP endpoint. Public by design:
// the claim token is meant to be published and carries no personal information.
const GLAMA_CLAIM = {
  $schema: "https://glama.ai/mcp/schemas/connector.json",
  claim: "glama_claim_RPQ-gOZYIyAtwnh5DBqwHB3o0UBdrEC1",
};

export const Route = createFileRoute("/api/public/mcp/.well-known/glama.json")({
  server: {
    handlers: {
      GET: async () =>
        Response.json(GLAMA_CLAIM, {
          headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
        }),
    },
  },
});
