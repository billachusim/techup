// Public address of the read-only Tech Faculty AI tools (MCP server), and the
// one-click install links shown to recruiters and AI agents on /hire.
// The techfaculty.ng address is served by /api/public/mcp, which forwards to
// the backend MCP function unchanged.
export const MCP_PUBLIC_URL = "https://techfaculty.ng/api/public/mcp";
export const MCP_SERVER_KEY = "techfaculty";

// btoa exists in browsers, workers and Node; the config is plain ASCII.
const toBase64 = (s: string) => btoa(s);

/** JSON config for Claude Desktop, Cursor, Windsurf and most MCP clients. */
export const mcpConfigJson = (url = MCP_PUBLIC_URL) =>
  JSON.stringify({ mcpServers: { [MCP_SERVER_KEY]: { url } } }, null, 2);

/** One-line terminal command for Claude Code. */
export const claudeCodeCommand = (url = MCP_PUBLIC_URL) =>
  `claude mcp add --transport http ${MCP_SERVER_KEY} ${url}`;

/** Cursor one-click install deeplink. */
export const cursorInstallUrl = (url = MCP_PUBLIC_URL) =>
  `cursor://anysphere.cursor-deeplink/mcp/install?name=${MCP_SERVER_KEY}&config=${encodeURIComponent(
    toBase64(JSON.stringify({ url })),
  )}`;

/** VS Code one-click install link. */
export const vscodeInstallUrl = (url = MCP_PUBLIC_URL) =>
  `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: MCP_SERVER_KEY, type: "http", url }))}`;
