import { describe, expect, it } from "vitest";
import {
  MCP_PUBLIC_URL,
  claudeCodeCommand,
  cursorInstallUrl,
  mcpConfigJson,
  vscodeInstallUrl,
} from "@/lib/mcp-connect";

describe("AI agent install links", () => {
  it("use the techfaculty.ng address, not the backend address", () => {
    expect(MCP_PUBLIC_URL).toBe("https://techfaculty.ng/api/public/mcp");
  });

  it("config file points the techfaculty server at that address", () => {
    expect(JSON.parse(mcpConfigJson())).toEqual({ mcpServers: { techfaculty: { url: MCP_PUBLIC_URL } } });
  });

  it("Cursor one-click link carries the address in its config", () => {
    const config = new URL(cursorInstallUrl()).searchParams.get("config") ?? "";
    expect(JSON.parse(atob(config))).toEqual({ url: MCP_PUBLIC_URL });
  });

  it("VS Code link and Claude Code command carry the address", () => {
    expect(JSON.parse(decodeURIComponent(vscodeInstallUrl().split("?")[1] ?? ""))).toEqual({
      name: "techfaculty",
      type: "http",
      url: MCP_PUBLIC_URL,
    });
    expect(claudeCodeCommand()).toBe(`claude mcp add --transport http techfaculty ${MCP_PUBLIC_URL}`);
  });
});
