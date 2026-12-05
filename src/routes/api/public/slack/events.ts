import { createFileRoute } from "@tanstack/react-router";
import { shouldConsider, type SlackMessageEvent } from "@/lib/slack-community";

// Slack Events API for the Tech Faculty NG app. Verifies Slack's signature, acks fast,
// answers questions in the background.
async function validSignature(
  secret: string,
  ts: string,
  raw: string,
  sig: string,
) {
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`v0:${ts}:${raw}`),
  );
  const expected =
    "v0=" +
    [...new Uint8Array(mac)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++)
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

export const Route = createFileRoute("/api/public/slack/events")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        let body: {
          type?: string;
          challenge?: string;
          event_id?: string;
          event?: SlackMessageEvent & { user?: unknown };
        };
        try {
          body = JSON.parse(raw);
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        if (body.type === "url_verification")
          return Response.json({ challenge: body.challenge });
        if (request.headers.get("x-slack-retry-num")) return new Response("ok");

        const secret = process.env["SLACK_SIGNING_SECRET"];
        if (!secret) return new Response("ok");
        const ok = await validSignature(
          secret,
          request.headers.get("x-slack-request-timestamp") ?? "0",
          raw,
          request.headers.get("x-slack-signature") ?? "",
        );
        if (!ok) return new Response("Unauthorized", { status: 401 });

        const e = body.event;
        // Bill, 27 Nov 2026: new workspace members get the welcome DM with their free entry task
        // (needs the team_join event subscribed in the Slack app; the daily talent sync covers it otherwise).
        if (
          body.type === "event_callback" &&
          (e as { type?: string } | undefined)?.type === "team_join"
        ) {
          const u = (
            e as unknown as {
              user?: {
                id?: string;
                is_bot?: boolean;
                real_name?: string;
                profile?: { email?: string };
              };
            }
          ).user;
          if (u?.id && !u.is_bot) {
            const { runAfterResponse } = await import("@/lib/worker-ctx");
            const { sendSlackWelcome } =
              await import("@/lib/slack-welcome.server");
            await runAfterResponse(() =>
              sendSlackWelcome(u.id!, {
                email: u.profile?.email,
                name: u.real_name,
                source: "team_join",
              }).then(() => undefined),
            );
          }
          return new Response("ok");
        }

        // TF Work copy (5 Dec 2026 audit): a new reply in an old thread (e.g. a Sept #general post) was never
        // copied, because the copier only re-reads threads under recent messages. Every thread reply Slack sends
        // us queues its thread for the next copy run (every 3 minutes).
        if (
          body.type === "event_callback" &&
          e &&
          (e as { type?: string }).type === "message" &&
          typeof e.thread_ts === "string" &&
          e.thread_ts !== e.ts &&
          typeof e.channel === "string"
        ) {
          const { runAfterResponse } = await import("@/lib/worker-ctx");
          const { queueSlackThread } =
            await import("@/lib/slack-mirror.server");
          await runAfterResponse(() =>
            queueSlackThread(e.channel as string, e.thread_ts as string),
          );
        }

        // TF Work copy (5 Dec 2026 audit, part 2): new messages, edits and deletions are copied within
        // one run instead of waiting for the chat's turn in the round robin.
        if (
          body.type === "event_callback" &&
          e &&
          (e as { type?: string }).type === "message" &&
          typeof e.channel === "string" &&
          !(typeof e.thread_ts === "string" && e.thread_ts !== e.ts)
        ) {
          const ev = e as {
            subtype?: string;
            deleted_ts?: string;
            previous_message?: { ts?: string };
            message?: { ts?: string; thread_ts?: string };
          };
          const editedReplyThread =
            ev.subtype === "message_changed" &&
            ev.message?.thread_ts &&
            ev.message.thread_ts !== ev.message.ts
              ? ev.message.thread_ts
              : undefined;
          const deletedTs =
            ev.subtype === "message_deleted"
              ? ev.deleted_ts || ev.previous_message?.ts
              : undefined;
          const { runAfterResponse } = await import("@/lib/worker-ctx");
          const { noteSlackChange, queueSlackThread } =
            await import("@/lib/slack-mirror.server");
          await runAfterResponse(async () => {
            await noteSlackChange(e.channel as string, { deletedTs });
            if (editedReplyThread)
              await queueSlackThread(e.channel as string, editedReplyThread);
          });
        }

        // Bill, 27 Nov 2026 (Slack audit): one answerer in Slack. The Slack desk routine answers;
        // the website assistant only runs when SLACK_ASSISTANT_ENABLED is "true".
        if (process.env["SLACK_ASSISTANT_ENABLED"] !== "true")
          return new Response("ok");
        const excluded = (
          process.env["SLACK_ASSISTANT_EXCLUDED_CHANNELS"] ?? ""
        )
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (
          body.type === "event_callback" &&
          e &&
          body.event_id &&
          shouldConsider(e, { excludedChannelIds: excluded })
        ) {
          const { runAfterResponse } = await import("@/lib/worker-ctx");
          const { handleSlackQuestion } =
            await import("@/lib/slack-community.server");
          await runAfterResponse(() => handleSlackQuestion(e, body.event_id!));
        }
        return new Response("ok");
      },
    },
  },
});
