import { describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/work-api.server";

const KEY = "tfw_" + "a".repeat(48);
let keyHash = "";

// Minimal chainable stand-in for the Supabase admin client.
function builder(table: string) {
  const result = () => {
    if (table === "app_work_api_keys")
      return {
        data: {
          id: "k1",
          label: "HR Desk",
          key_hash: keyHash,
          sender_id: "u1",
          revoked_at: null,
        },
        error: null,
      };
    if (table === "profiles")
      return { data: { name: "Tech Faculty NG" }, error: null };
    return { data: null, error: null, count: 0 };
  };
  const b: Record<string, unknown> = {};
  for (const m of [
    "select",
    "eq",
    "gte",
    "insert",
    "update",
    "in",
    "limit",
    "order",
  ])
    b[m] = () => b;
  b.maybeSingle = async () => result();
  b.then = (res: (v: unknown) => unknown) => res(result());
  return b;
}
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (t: string) => builder(t),
    rpc: async () => ({ data: null, error: null }),
  },
}));

const call = async (body: unknown, key = KEY) => {
  const { handleWorkMcp } = await import("@/lib/work-mcp.server");
  const res = await handleWorkMcp(
    new Request("https://x/api/public/work-mcp/" + key, {
      method: "POST",
      body: JSON.stringify(body),
    }),
    key,
  );
  return {
    status: res.status,
    body: res.status === 202 ? null : await res.json(),
  };
};

describe("TF Work MCP connector", () => {
  it("answers initialize, tools/list and whoami for a valid key", async () => {
    keyHash = await sha256Hex(KEY);
    const init = await call({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    });
    expect(init.body.result.serverInfo.name).toBe("tf-work");
    expect(init.body.result.protocolVersion).toBe("2025-06-18");
    const list = await call({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const names = list.body.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "inbox",
        "read_conversation",
        "post_message",
        "send_dm",
        "add_reaction",
      ]),
    );
    const who = await call({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "whoami", arguments: {} },
    });
    expect(who.body.result.structuredContent).toEqual({
      desk: "HR Desk",
      posts_as: "Tech Faculty NG",
      user_id: "u1",
    });
    const note = await call({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    expect(note.status).toBe(202);
  });

  it("rejects bad input and unknown keys", async () => {
    keyHash = await sha256Hex(KEY);
    const bad = await call({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "post_message", arguments: { text: "hi" } },
    });
    expect(bad.body.result.isError).toBe(true);
    keyHash = "nope";
    const denied = await call({ jsonrpc: "2.0", id: 5, method: "initialize" });
    expect(denied.status).toBe(401);
  });
});
