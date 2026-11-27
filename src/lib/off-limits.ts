// People Bill has said we must never contact or add to Slack channels (do-not-contact list).
// Only full names and Slack ids are matched, so a common first name never blocks someone else.
// Bill, 27 Nov 2026 (Slack audit): an off-limits person was auto-added to a role channel on 23 Nov.

const NAMES = [
  "ifunanya okoye",
  "nchedo umunnealam",
  "ella gale",
  "isaac emeti",
  "chiamaka emeti",
  "ice hub",
  "vas recruiting",
  "vas recruiting agency",
];
const SLACK_IDS = ["U0CEDGPCU5B"]; // Ifunanya Okoye

const norm = (s?: string | null) => (s ?? "").toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

export function isOffLimits(p: { name?: string | null; slackUserId?: string | null }): boolean {
  if (p.slackUserId && SLACK_IDS.includes(p.slackUserId)) return true;
  const n = norm(p.name);
  return !!n && NAMES.some((x) => n === x || n.startsWith(`${x} `) || n.endsWith(` ${x}`));
}
