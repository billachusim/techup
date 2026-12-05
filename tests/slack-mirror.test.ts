import { describe, expect, it, vi } from "vitest";

// Fake Slack: one channel with a thread, #random (never touched), and one DM.
const slack: Record<string, (q: Record<string, string>) => unknown> = {
  "auth.test": () => ({ ok: true, user_id: "UUS" }),
  "users.list": () => ({
    ok: true,
    members: [
      { id: "UADA", profile: { display_name: "Ada", email: "ada@x.com" } },
      { id: "UBOB", real_name: "Bob" },
    ],
  }),
  "conversations.list": () => ({
    ok: true,
    channels: [
      {
        id: "CDEAL",
        name: "tf-deal-finders",
        is_private: true,
        topic: { value: "Deals" },
      },
      { id: "C05DB1ZBAG7", name: "random" },
      { id: "DIM1", is_im: true, user: "UADA" },
    ],
  }),
  "conversations.members": () => ({ ok: true, members: ["UADA", "UBOB"] }),
  "pins.list": () => ({ ok: true, items: [{ message: { ts: "200.1" } }] }),
  "conversations.history": (q) =>
    q.channel === "CDEAL"
      ? {
          ok: true,
          has_more: false,
          messages: [
            { ts: "200.1", user: "UADA", text: "hi <@UBOB>" },
            {
              ts: "100.1",
              user: "UBOB",
              text: "hello",
              reply_count: 1,
              latest_reply: "150.1",
            },
            {
              ts: "90.1",
              subtype: "channel_join",
              user: "UADA",
              text: "joined",
            },
          ],
        }
      : { ok: true, has_more: false, messages: [] },
  "conversations.replies": () => ({
    ok: true,
    has_more: false,
    messages: [
      { ts: "100.1", user: "UBOB", text: "hello" },
      { ts: "150.1", user: "UADA", text: "reply", thread_ts: "100.1" },
    ],
  }),
};
const calls: string[] = [];
const queries: { m: string; q: Record<string, string> }[] = [];
vi.mock("@/lib/slack.server", () => ({
  slackGet: async (m: string, q: Record<string, string> = {}) => {
    calls.push(m + (q.channel ? ":" + q.channel : ""));
    queries.push({ m, q });
    return slack[m]!(q);
  },
}));

function fakeDb(preset?: Record<string, unknown>[]) {
  const rpcs: { fn: string; args: Record<string, unknown> }[] = [];
  const updates: Record<string, unknown>[] = [];
  let mirror: Record<string, unknown>[] = [];
  const table = (name: string) => {
    const q: Record<string, unknown> = {};
    const chain = {
      select: () => chain,
      not: () => chain,
      order: () => chain,
      limit: () => chain,
      eq: () => chain,
      is: () => chain,
      in: () => chain,
      upsert: (rows: Record<string, unknown>[]) => {
        if (preset) {
          mirror = preset;
          return Promise.resolve({});
        }
        mirror = rows.map((r) => ({
          ...r,
          backfill_done: false,
          threads_pending: [],
          copied: 0,
        }));
        return Promise.resolve({});
      },
      update: (row: Record<string, unknown>) => {
        updates.push(row);
        return chain;
      },
      then: (res: (v: unknown) => void) =>
        res({
          data:
            name === "app_slack_mirror"
              ? mirror
              : name === "app_slack_people"
                ? [{ slack_user_id: "UADA", user_id: "u-ada" }]
                : [],
          ...q,
        }),
    };
    return chain;
  };
  const db = {
    from: table,
    rpc: async (fn: string, args: Record<string, unknown>) => {
      rpcs.push({ fn, args });
      if (fn === "app_slack_import_channel") return { data: "conv-1" };
      if (fn === "app_slack_import_messages")
        return {
          data: {
            added: (args.p_rows as unknown[]).length,
            updated: 0,
            skipped: 0,
          },
        };
      if (fn === "app_slack_files_pending") return { data: [] };
      if (fn === "app_mirror_slack_rows")
        return { data: { added: 0, duplicates: 0, skipped: 0 } };
      return { data: 1 };
    },
  };
  return { db, rpcs, updates };
}

describe("runSlackMirror", () => {
  it("copies people, channels, history and threads, and never touches #random", async () => {
    const { runSlackMirror } = await import("@/lib/slack-mirror.server");
    const { db, rpcs, updates } = fakeDb();
    const res = await runSlackMirror(db as never);
    expect(res.errors).toEqual([]);
    expect(calls.some((c) => c.includes("C05DB1ZBAG7"))).toBe(false);

    const people = rpcs.find((r) => r.fn === "app_slack_import_people")!.args
      .p_rows as { id: string; email: string }[];
    expect(people.map((p) => p.id)).toEqual(["UADA", "UBOB"]);
    expect(people[0]!.email).toBe("ada@x.com");

    const ch = rpcs.find((r) => r.fn === "app_slack_import_channel")!.args
      .p as Record<string, unknown>;
    expect(ch).toMatchObject({
      id: "CDEAL",
      name: "tf-deal-finders",
      is_private: true,
      topic: "Deals",
      members: ["UADA", "UBOB"],
    });

    const batches = rpcs
      .filter((r) => r.fn === "app_slack_import_messages")
      .map(
        (r) =>
          r.args.p_rows as {
            ts: string;
            body: string;
            thread_ts: string | null;
          }[],
      );
    // History oldest first, join message skipped, mention resolved; then the thread reply.
    expect(batches[0]!.map((m) => m.ts)).toEqual(["100.1", "200.1"]);
    expect(batches[0]![1]!.body).toBe("hi @Bob");
    expect(batches[1]!.map((m) => [m.ts, m.thread_ts])).toEqual([
      ["150.1", "100.1"],
    ]);
    expect(res.threadsRead).toBe(1);
    expect(
      updates.some(
        (u) =>
          u.backfill_done === true &&
          Array.isArray(u.threads_pending) &&
          (u.threads_pending as unknown[]).length === 0,
      ),
    ).toBe(true);
  });

  it("copies new messages while a chat's history is still being copied, a few pages a run", async () => {
    const { runSlackMirror } = await import("@/lib/slack-mirror.server");
    queries.length = 0;
    const { db } = fakeDb([
      {
        channel_id: "CDEAL",
        kind: "channel",
        last_ts: "200.1",
        backfill_done: false,
        backfill_cursor: "older-page",
        checked_at: "2026-12-05T08:00:00Z",
        threads_pending: [],
        copied: 0,
      },
    ]);
    const res = await runSlackMirror(db as never);
    expect(res.errors).toEqual([]);
    const hist = queries.filter(
      (x) => x.m === "conversations.history" && x.q.channel === "CDEAL",
    );
    // First the new messages (from the last copied one or a week back), then the older page.
    expect(hist[0]!.q.oldest).toBeDefined();
    expect(Number(hist[0]!.q.oldest)).toBeLessThanOrEqual(200.1);
    expect(hist[1]!.q.cursor).toBe("older-page");
    expect(hist.length).toBeLessThanOrEqual(3);
  });

  it("reads the owner's chats with a message in the last 2 hours first", async () => {
    const { runSlackMirror } = await import("@/lib/slack-mirror.server");
    queries.length = 0;
    const now = Date.now() / 1000;
    const ownerCalls: string[] = [];
    process.env["SLACK_USER_TOKEN"] = "test-token";
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string) => {
      const u = new URL(url);
      const m = u.pathname.replace("/api/", "");
      const q = Object.fromEntries(u.searchParams);
      ownerCalls.push(m + (q.channel ? ":" + q.channel : ""));
      const body =
        m === "auth.test"
          ? { ok: true, user_id: "U05DRHRLT42" }
          : m === "conversations.list"
            ? {
                ok: true,
                channels: [
                  { id: "DBUSY", is_im: true, user: "UBOB" },
                  { id: "DHOT", is_im: true, user: "UADA" },
                ],
              }
            : { ok: true, has_more: false, messages: [] };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    try {
      const { db } = fakeDb([
        {
          channel_id: "DBUSY", // a message 5 hours ago, checked 10 minutes ago
          kind: "im",
          slack_user_id: "UBOB",
          last_ts: String(now - 5 * 3600),
          backfill_done: true,
          checked_at: new Date((now - 600) * 1000).toISOString(),
          threads_pending: [],
          copied: 0,
        },
        {
          channel_id: "DHOT", // a message 10 minutes ago, checked 1 minute ago
          kind: "im",
          slack_user_id: "UADA",
          last_ts: String(now - 600),
          backfill_done: true,
          checked_at: new Date((now - 60) * 1000).toISOString(),
          threads_pending: [],
          copied: 0,
        },
      ]);
      const res = await runSlackMirror(db as never);
      const order = ownerCalls.filter((c) =>
        c.startsWith("conversations.history"),
      );
      expect(order).toEqual([
        "conversations.history:DHOT",
        "conversations.history:DBUSY",
      ]);
      expect(res.ownerHot).toBe(1);
    } finally {
      globalThis.fetch = realFetch;
      delete process.env["SLACK_USER_TOKEN"];
    }
  });
  it("every 6 hours finds new replies on older threads and copies Slack pins", async () => {
    const { runSlackMirror } = await import("@/lib/slack-mirror.server");
    const now = Date.now() / 1000;
    const old = (now - 60 * 86400).toFixed(6); // a thread started two months ago
    const reply = (now - 3600).toFixed(6); // replied an hour ago
    const saved = slack["conversations.history"]!;
    slack["conversations.history"] = (q) =>
      q.channel === "CDEAL"
        ? {
            ok: true,
            has_more: false,
            messages: [
              {
                ts: old,
                user: "UADA",
                text: "welcome",
                reply_count: 3,
                latest_reply: reply,
                pinned_to: ["CDEAL"],
              },
            ],
          }
        : { ok: true, has_more: false, messages: [] };
    queries.length = 0;
    const { db, updates } = fakeDb([
      {
        channel_id: "CDEAL",
        kind: "channel",
        last_ts: reply,
        backfill_done: true,
        checked_at: new Date().toISOString(), // read a moment ago, after the reply
        pins_checked_at: new Date(Date.now() - 7 * 3600_000).toISOString(),
        threads_pending: [],
        copied: 0,
      },
    ]);
    try {
      await runSlackMirror(db as never);
    } finally {
      slack["conversations.history"] = saved;
    }
    const hist = queries.find((x) => x.m === "conversations.history")!;
    expect(Number(hist.q.oldest)).toBeLessThan(now - 89 * 86400);
    expect(
      queries.some((x) => x.m === "conversations.replies" && x.q.ts === old),
    ).toBe(true);
    expect(updates.some((u) => typeof u.pinned_at === "string")).toBe(true);
  });
});
