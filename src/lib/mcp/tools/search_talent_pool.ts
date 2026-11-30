import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { SITE, matches, publicClient, toolError } from "../_shared/publicClient";

type TalentRow = {
  id: string;
  full_name: string | null;
  headline: string | null;
  city: string | null;
  country: string | null;
  skills: string[] | null;
  tools: string[] | null;
  is_vetted: boolean | null;
};

// Public, unauthenticated tool: kept deliberately thin so it points businesses to the hiring
// flow instead of serving as a bulk export. A search term is required, results are capped,
// and experience, hours, availability, work mode and city are never returned here.
const MAX_RESULTS = 5;
const MAX_SKILLS = 5;
// Per-instance quota so the tool can't be used to bulk-scrape the directory.
const WINDOW_MS = 60_000;
const MAX_CALLS_PER_WINDOW = 20;
const calls: number[] = [];
function overQuota(now = Date.now()) {
  while (calls.length && now - calls[0]! > WINDOW_MS) calls.shift();
  if (calls.length >= MAX_CALLS_PER_WINDOW) return true;
  calls.push(now);
  return false;
}

export default defineTool({
  name: "search_talent_pool",
  title: "Search the talent pool",
  description:
    "Find a few matching people in Tech Faculty's public talent pool for a skill or role, for businesses looking to hire. Returns first names, headlines, top skills and profile links only (at most 5); introductions and full details go through Tech Faculty.",
  inputSchema: {
    query: z.string().trim().min(2).max(100).describe("Skill, tool or role to match, e.g. 'react developer' or 'video editing'."),
    vettedOnly: z.boolean().optional().describe("Only talent with a Vetted badge (passed a Tech Faculty assessment or work trial, or a Tech Faculty student/graduate)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, vettedOnly }) => {
    if (overQuota()) return toolError("Too many talent searches right now. Please try again in a minute, or browse https://techfaculty.ng/talent/pool.");
    const supabase = publicClient();
    if (!supabase) return toolError("The talent pool is unavailable right now. See https://techfaculty.ng/talent/pool.");
    const { data, error } = await supabase.rpc("list_public_talent");
    if (error) return toolError("Could not load the talent pool. See https://techfaculty.ng/talent/pool.");
    const found = ((data ?? []) as TalentRow[]).filter(
      (t) => (!vettedOnly || t.is_vetted) && matches(query, t.headline, t.skills ?? [], t.tools ?? []),
    );
    const talent = found.slice(0, MAX_RESULTS).map((t) => ({
      firstName: (t.full_name ?? "").trim().split(/\s+/)[0] ?? "",
      headline: t.headline ?? "",
      topSkills: [...(t.skills ?? []), ...(t.tools ?? [])].slice(0, MAX_SKILLS),
      vetted: Boolean(t.is_vetted),
      profileUrl: `${SITE}/talent/pool/${t.id}`,
    }));
    const result = {
      returned: talent.length,
      howToHire: `Send a brief at ${SITE}/hire and Tech Faculty will shortlist and introduce matching talent, or open a profile to request an introduction.`,
      talent,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result };
  },
});
