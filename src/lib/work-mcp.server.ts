// TF Work as a Claude connector (MCP, Streamable HTTP, stateless JSON responses). Bill, 4 Dec 2026.
// Address: https://techfaculty.ng/api/public/work-mcp/<desk key> (or the key as "Authorization: Bearer").
// Every tool runs the same action as the REST desk API in work-api.server.ts, with the same limits and log.
import { z } from "zod";
import {
  Inputs,
  WORK_API_RATE_PER_MINUTE,
  actions,
  auditCall,
  errorOut,
  overRateLimit,
  resolveKey,
} from "@/lib/work-api.server";

const PROTOCOL = "2025-06-18";
const SUPPORTED = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);

type Tool = {
  name: string;
  description: string;
  schema: z.ZodTypeAny;
  inputSchema: Record<string, unknown>;
  readOnly: boolean;
  run: (
    ctx: Parameters<typeof actions.me>[0],
    input: never,
  ) => Promise<unknown>;
};

const str = (description: string) => ({ type: "string", description });
const num = (description: string) => ({
  type: "integer",
  description,
  minimum: 1,
  maximum: 200,
});
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const SINCE = str(
  "Only messages after this ISO time, e.g. 2026-12-04T09:00:00Z",
);
const CHANNEL = str(
  'Chat: channel name ("general" or "#general"), Slack channel id (C0...), or TF Work chat id',
);

const TOOLS: Tool[] = [
  {
    name: "whoami",
    description:
      "Which desk this connection is, and the TF Work account it posts as.",
    schema: z.object({}),
    inputSchema: obj({}),
    readOnly: true,
    run: (ctx) => actions.me(ctx),
  },
  {
    name: "list_conversations",
    description:
      "List TF Work chats this desk can see: public channels plus every DM, support and project chat its account is in. Newest activity first.",
    schema: Inputs.conversations,
    inputSchema: obj({
      kind: {
        type: "string",
        enum: ["channel", "direct", "support", "project", "all"],
      },
      query: str("Filter by name"),
      limit: num("Max results (default 50)"),
    }),
    readOnly: true,
    run: (ctx, i) => actions.conversations(ctx, i),
  },
  {
    name: "read_conversation",
    description:
      "Read messages in a channel or DM, oldest to newest (thread replies are read with read_thread).",
    schema: Inputs.history,
    inputSchema: obj(
      {
        channel: CHANNEL,
        since: SINCE,
        before: str("Only messages before this ISO time (for paging back)"),
        limit: num("Max messages (default 50)"),
      },
      ["channel"],
    ),
    readOnly: true,
    run: (ctx, i) => actions.history(ctx, i),
  },
  {
    name: "read_thread",
    description: "Read a message and all replies in its thread.",
    schema: Inputs.replies,
    inputSchema: obj({ message_id: str("The thread's first message id") }, [
      "message_id",
    ]),
    readOnly: true,
    run: (ctx, i) => actions.replies(ctx, i),
  },
  {
    name: "inbox",
    description:
      'New messages for this desk since a time (default: last 24 hours): its DMs, support and project chats, mentions of it, and replies in its threads. Excludes the desk\'s own messages, and messages copied from Slack (Slack\'s own desks answer those) unless include_slack_copies is true. Each message has source: "app" (written in TF Work) or "slack" (copied from Slack).',
    schema: Inputs.inbox,
    inputSchema: obj({
      since: SINCE,
      limit: num("Max messages (default 50)"),
      include_slack_copies: {
        type: "boolean",
        description:
          "Also return messages copied from Slack (default false: only messages written in TF Work)",
      },
    }),
    readOnly: true,
    run: (ctx, i) => actions.inbox(ctx, i),
  },
  {
    name: "search_messages",
    description:
      "Search message text across chats this desk can read, or in one chat.",
    schema: Inputs.search,
    inputSchema: obj(
      {
        query: str("Words to find"),
        channel: CHANNEL,
        since: SINCE,
        limit: num("Max results (default 50)"),
      },
      ["query"],
    ),
    readOnly: true,
    run: (ctx, i) => actions.search(ctx, i),
  },
  {
    name: "find_person",
    description:
      "Find a person's TF Work account by the email they sign in with.",
    schema: Inputs.lookup,
    inputSchema: obj({ email: str("Email address") }, ["email"]),
    readOnly: true,
    run: (ctx, i) => actions.lookup(ctx, i),
  },
  {
    name: "post_message",
    description:
      "Post a message in a channel or chat as this desk, or reply in a thread (thread_root). Pass ref to make retries safe (same ref posts once).",
    schema: Inputs.post,
    inputSchema: obj(
      {
        channel: CHANNEL,
        text: str("Message text (max 4000 characters)"),
        thread_root: str("Reply in the thread of this message id"),
        also_in_channel: {
          type: "boolean",
          description: "Also show a thread reply in the channel",
        },
        desk: str(
          'Which desk is writing, shown as the sender name, e.g. "HR Desk" (default: this connection\'s name)',
        ),
        ref: str(
          "Your own unique id for this post, so a retry never posts twice",
        ),
      },
      ["channel", "text"],
    ),
    readOnly: false,
    run: (ctx, i) => actions.post(ctx, i),
  },
  {
    name: "send_dm",
    description:
      "Send a direct message as this desk to a person, by the email they sign in with (or their user_id). Opens the DM if it does not exist yet.",
    schema: Inputs.dm,
    inputSchema: obj(
      {
        email: str("Their email"),
        user_id: str("Their TF Work user id"),
        text: str("Message text (max 4000 characters)"),
        desk: str(
          'Which desk is writing, shown as the sender name, e.g. "HR Desk" (default: this connection\'s name)',
        ),
        ref: str(
          "Your own unique id for this message, so a retry never sends twice",
        ),
      },
      ["text"],
    ),
    readOnly: false,
    run: (ctx, i) => actions.dm(ctx, i),
  },
  {
    name: "add_reaction",
    description:
      "React to a message with an emoji as this desk (or remove that reaction).",
    schema: Inputs.react,
    inputSchema: obj(
      {
        message_id: str("Message id"),
        emoji: str("The emoji itself, e.g. ✅ or 👍"),
        remove: { type: "boolean" },
      },
      ["message_id", "emoji"],
    ),
    readOnly: false,
    run: (ctx, i) => actions.react(ctx, i),
  },
  {
    name: "log_submission",
    description:
      "Log talent work sent in TF Work as a submission. The website gives it the next SUB number (never number SUBs by hand), runs the duplicate check, and sends it to the Finance Master Submissions tab for the normal review. Pass the talent's sign-in email, the task id (e.g. COM-02), and the ids of the talent's messages that hold the work (their files and links are taken from them) and/or links. Work sent back for a fix and logged again keeps the same SUB. Never approves anything.",
    schema: Inputs.logSubmission,
    inputSchema: obj(
      {
        email: str("The talent's sign-in email"),
        task_id: str("Task id from the task bank, e.g. COM-02 or WRI-03"),
        task_title: str("Task name, only if the task is not in the task bank"),
        entry: {
          type: "boolean",
          description:
            "Free entry task? (default: from the task bank and whether the talent has an approved task)",
        },
        links: {
          type: "array",
          items: { type: "string" },
          maxItems: 10,
          description: "Links to the work",
        },
        message_ids: {
          type: "array",
          items: { type: "string" },
          maxItems: 20,
          description:
            "Ids of the talent's own messages holding the work (files up to 10)",
        },
        note: str("Short note for the reviewer"),
        client: str(
          "Client the work is for, or a potential client (e.g. Kelmoor)",
        ),
        desk: str(
          'Which desk is logging it, e.g. "HR Desk" (default: this connection\'s name)',
        ),
      },
      ["email", "task_id"],
    ),
    readOnly: false,
    run: (ctx, i) => actions.logSubmission(ctx, i),
  },
  {
    name: "get_submission",
    description:
      "Open one SUB issued by the website: talent, task, status, links, note, client, duplicate matches, AI note and its photos (shown to you as images, up to 4; every file also has a link).",
    schema: Inputs.getSubmission,
    inputSchema: obj({ sub: str("SUB id, e.g. SUB-00412") }, ["sub"]),
    readOnly: true,
    run: (ctx, i) => actions.getSubmission(ctx, i),
  },
];

type Rpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: CORS });

export async function handleWorkMcp(
  request: Request,
  splat: string,
): Promise<Response> {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST")
    return new Response("Method not allowed", {
      status: 405,
      headers: { ...CORS, Allow: "POST" },
    });

  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const secret =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    splat.replace(/^\/+|\/+$/g, "");
  const key = await resolveKey(supabaseAdmin, secret);
  if (!key)
    return reply(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32001,
          message:
            "Unauthorized: this connector address has no valid TF Work desk key",
        },
      },
      401,
    );

  const msg = (await request.json().catch(() => null)) as Rpc | Rpc[] | null;
  if (!msg || Array.isArray(msg))
    return reply(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Send one JSON-RPC request" },
      },
      400,
    );
  const id = msg.id ?? null;
  const ok = (result: unknown) => reply({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) =>
    reply({ jsonrpc: "2.0", id, error: { code, message } });

  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.["protocolVersion"] ?? "");
      return ok({
        protocolVersion: SUPPORTED.has(asked) ? asked : PROTOCOL,
        capabilities: { tools: {} },
        serverInfo: { name: "tf-work", title: "TF Work", version: "1.0.0" },
        instructions: `TF Work is Tech Faculty's own team chat (work.techfaculty.ng). You are the "${key.label}". Use inbox to see what is new for this desk, read_conversation to read a chat, post_message or send_dm to reply. Never tell anyone to create a new account: everyone signs in with their existing Tech Faculty account.`,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: {
            readOnlyHint: t.readOnly,
            destructiveHint: false,
            openWorldHint: false,
          },
        })),
      });
    case "tools/call": {
      const name = String(msg.params?.["name"] ?? "");
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return fail(-32602, `Unknown tool: ${name}`);
      if (await overRateLimit(supabaseAdmin, key.id)) {
        await auditCall(supabaseAdmin, key.id, "MCP", name, 429);
        return ok({
          content: [
            {
              type: "text",
              text: `Rate limit: ${WORK_API_RATE_PER_MINUTE} calls a minute. Wait a minute and try again.`,
            },
          ],
          isError: true,
        });
      }
      let status = 200;
      let out: unknown;
      try {
        out = await tool.run(
          { admin: supabaseAdmin, key },
          tool.schema.parse(msg.params?.["arguments"] ?? {}) as never,
        );
      } catch (e) {
        ({ status, out } = errorOut(e));
      }
      await auditCall(supabaseAdmin, key.id, "MCP", name, status);
      // A SUB's photos go to the desk's AI as images, so it can judge them.
      const images: { type: "image"; data: string; mimeType: string }[] = [];
      if (name === "get_submission" && status === 200) {
        const { submissionImages } =
          await import("@/lib/talent-submissions.server");
        const files =
          (
            out as {
              files?: { bucket?: string; path?: string; mime: string | null }[];
            }
          ).files ?? [];
        for (const img of await submissionImages(files).catch(() => []))
          images.push({ type: "image", ...img });
      }
      return ok({
        content: [
          { type: "text", text: JSON.stringify(out, null, 1) },
          ...images,
        ],
        ...(status === 200 ? { structuredContent: out } : { isError: true }),
      });
    }
    default:
      // Notifications (no id) are accepted silently.
      if (msg.id === undefined || msg.id === null)
        return new Response(null, { status: 202, headers: CORS });
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}
