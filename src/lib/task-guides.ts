// "How to pass" box for the tasks most often sent back (advisor, 6 Dec 2026: of SUB-00400 to 00429
// DES-01 passed 0 of 5, WRI-01 0 of 4, WRI-03 0 of 2). Three checks the review desk uses, plus one
// example of work that passes. Same wording as the Writing & social / Design & video tasker guides.

export type TaskGuide = { checklist: [string, string, string]; example: string };

export const TASK_GUIDES: Record<string, TaskGuide> = {
  "DES-01": {
    checklist: [
      "One real service from techfaculty.ng/services, with its exact price and its page link printed on the design.",
      "Our colours (black, white, electric green) and the real Tech Faculty logo. Clear headline, readable on a phone.",
      "Send the PNG (1080x1350 or 1080x1920) AND an editable Canva or Figma link. No watermark, no stock template left unchanged.",
    ],
    example:
      "Black background, big white headline \"Customers can't find you on Google?\", green line \"Google Business Profile Setup from ₦15,000\", three short ticks (Maps, photos, reviews), logo top left, techfaculty.ng/services/google-business-profile-setup at the bottom. PNG plus Canva link.",
  },
  "WRI-01": {
    checklist: [
      "All 3 posts are about ONE service from techfaculty.ng/services, with its real price and exact link.",
      "Each post has a hook line, the caption, the link and #ad, plus a 2-line short version for WhatsApp status.",
      "Your own words: no copy-paste from the site or a chatbot, no income promises, no false claims.",
    ],
    example:
      "Hook: \"Your shop is open. Is it on Google?\" Caption: \"Most people search before they walk in. If your business is not on Google Maps, they walk into the shop next door. We set up your Google Business Profile with photos, hours and your phone number from ₦15,000. techfaculty.ng/services/google-business-profile-setup #ad\" Status version: \"Not on Google Maps yet? We set you up from ₦15,000. techfaculty.ng/services/google-business-profile-setup\"",
  },
  "WRI-03": {
    checklist: [
      "Ask for the outline first and follow it: same headings, same order. 400 to 600 words.",
      "Plain Nigerian English, short paragraphs, real local examples, at most one link per section.",
      "Original text in a Google Doc from your own account, shared as \"Anyone with the link can view\". Chatbot text is sent back.",
    ],
    example:
      "Title: \"How a Nnewi spare parts shop gets found on Google\". Opening: \"Ask any trader at Nkwo Nnewi where new customers come from and many will say 'from people who already know me'. Today, a lot of those people check Google first.\" Then the outline's 3 headings, each 120 to 180 words, one link to the service page, and a 2-line close.",
  },
};

export const taskGuide = (id: string | null | undefined): TaskGuide | undefined => (id ? TASK_GUIDES[id] : undefined);

/** Bill's TASK RULE 1+2+2 (6 Dec 2026): brand-new talents see engagement (COM-02) and a sales task (SAL-01) first. */
export const ENTRY_FIRST_IDS = ["COM-02", "SAL-01"];

/** Entry tasks to show a new talent: COM-02 and SAL-01 first, then their own family's entry tasks. */
export function entryTasksFor<T extends { id: string; family: string; use_as: string }>(tasks: T[], family: string | null, heldIds: Set<string>): T[] {
  const ok = (t: T) => /^(free entry|both)/i.test(t.use_as) && !heldIds.has(t.id);
  const first = ENTRY_FIRST_IDS.map((id) => tasks.find((t) => t.id === id)).filter((t): t is T => !!t && ok(t));
  const mine = tasks.filter((t) => t.family === family && ok(t) && !ENTRY_FIRST_IDS.includes(t.id));
  return [...first, ...mine];
}
