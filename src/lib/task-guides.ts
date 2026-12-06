// "How to pass" box on every task card: three checks the review desk uses, plus one example that
// passes (advisor, 6 Dec 2026, after DES-01/WRI-01/WRI-03 passed 0 of 11 on the website).
// Same wording as the tasker guides and the Finance Master Task bank.

export type TaskGuide = {
  checklist: [string, string, string];
  example: string;
  /** A real piece of passed work to look at (our posted video, verified flyer...). */
  link?: { href: string; label: string };
  /** Outreach task: the talent must name Tech Faculty and leave our official contacts. */
  outreach?: boolean;
};

/** Bill, 6 Dec 2026 (GM inbox row 4232): every outreach task, online or in person. */
export const OFFICIAL_CONTACTS =
  "WhatsApp 0806 859 7140, email thetechfaculty@gmail.com, and the link to the service you showed them (techfaculty.ng/services/<service>, or techfaculty.ng/services for several)";
export const OUTREACH_RULE = `Required: say clearly that you are reaching out for Tech Faculty, and leave our official contacts as the way we will reach them (${OFFICIAL_CONTACTS}). Never "message me". Proof without both is sent back.`;
export const OUTREACH_IDS = ["SAL-01", "SAL-03", "SAL-04", "SAL-05", "SAL-06", "SAL-07", "SAL-10", "SAL-11", "SAL-12", "SAL-13", "SAL-14", "SAL-17"];

const GBP = "techfaculty.ng/services/google-business-profile-setup";
const OUR_VIDEO = { href: "https://www.tiktok.com/@thetechfaculty/video/7714980685798460692", label: "See a passed talent video on our TikTok" };

// Bill, 6 Dec 2026: every task gets a "How to pass" box (3 checks + one example that passes),
// with a real sample from our own library where we have one.
export const TASK_GUIDES: Record<string, TaskGuide> = {
  // ---------- Developers & testers ----------
  "DEV-01": {
    checklist: [
      "5 real, different problems on the site we name: bugs, broken links, wrong prices or confusing steps. Not opinions about colours.",
      "For each one: page link, device and browser, steps, what you expected, what happened.",
      "A screenshot you took yourself on the day for every problem.",
    ],
    example:
      "\"3. techfaculty.ng/services on Tecno Spark 10, Chrome. Tap 'Send a brief', leave phone empty, tap Send. Expected: an error telling me to add a phone. Got: the button spins forever. Screenshot 3.\"",
  },
  "DEV-02": {
    checklist: [
      "The app used on 3 different days, with at least one dated screenshot each day.",
      "3 to 5 specific findings with steps. \"Everything worked fine\" is not a report.",
      "Your phone model and Android version, and the email you signed in with.",
    ],
    example:
      "\"Day 2 (Sat 5 Dec), Infinix Hot 30, Android 13: in Dear Claire, after I posted a diary entry and pressed back, the entry vanished until I closed and reopened the app. Steps: ... Screenshot day2-a.\"",
  },
  "DEV-03": {
    checklist: [
      "Matches the written brief exactly and works on a phone.",
      "A working preview link (PR, Lovable change, StackBlitz or CodeSandbox) from your own account.",
      "A short note: what you built and how to test it in 3 steps.",
    ],
    example: "\"Fixed the brief form on /services: phone is now required and shows 'Add your WhatsApp number'. Preview: <link>. Test: open /services, leave phone empty, press Send.\"",
  },
  // ---------- Design & video ----------
  "DES-01": {
    checklist: [
      "One real service from techfaculty.ng/services, with its exact price and link printed on the design.",
      "Our colours (black, white, electric green) and the real Tech Faculty logo. Clear headline, readable on a phone.",
      "Send the PNG (1080x1350 or 1080x1920) AND an editable Canva or Figma link. No watermark, no stock template left unchanged.",
    ],
    example: "Our verified Google Maps flyer: one service, one big headline, three short lines, the price in green, the order link and our WhatsApp number.",
    link: { href: "/examples/flyer-google-business-profile.jpg", label: "See the flyer" },
  },
  "DES-02": {
    checklist: [
      "Filmed live on your phone: your own face and voice in a real Nigerian place, best as a short natural chat with a friend or business owner. No slideshows, AI or stock scenes.",
      "Vertical, 30 to 45 seconds, clear lively sound, our logo and the exact techfaculty.ng/services page on screen.",
      "Postable on our pages as it is. Videos are graded out of 10 and paid only at 8 or above.",
    ],
    example: "A salon owner and a friend at her shop: \"Customers say they can't find you on Google.\" \"So what do I do?\" Friend shows the Google setup page on her phone, the price and link appear on screen, both smile at the camera. 38 seconds.",
  },
  "DES-03": {
    checklist: [
      "Cut to the best 15 to 60 seconds of the raw clip, with a hook in the first 2 seconds.",
      "Captions that match the audio word for word, and the right link on screen.",
      "Vertical (9:16), clean export: no watermark, not a screen recording. Graded out of 10, paid at 8 or above.",
    ],
    example: "Our Short-Video Editing promo, made by a talent and posted on our pages: fast hook, clean captions, link at the end.",
    link: OUR_VIDEO,
  },
  "DES-04": {
    checklist: [
      "Follows the client brief exactly: their name, prices, colours and logo as given.",
      "Every price and phone number checked against the brief. One typo fails it.",
      "Final files in the size the brief asks for, plus an editable link.",
    ],
    example: "A salon price list: client logo on top, 12 services in two clean columns with prices, client WhatsApp at the bottom, PNG for status plus a print PDF.",
  },
  "DES-05": {
    checklist: [
      "Each clip is one clear point that makes sense on its own, 15 to 45 seconds, hook in the first 2 seconds.",
      "Captions match the audio, and the right link is on screen.",
      "Vertical (9:16), clean export, no two clips repeating the same moment.",
    ],
    example: "From a 40-minute class: \"The one Excel shortcut that saves you an hour\", 27 seconds, captions, techfaculty.ng link at the end.",
    link: OUR_VIDEO,
  },
  "DES-06": {
    checklist: [
      "Follows the client brief exactly and says only what is true about the product.",
      "Your own face and voice, natural light, clear sound, vertical, 30 to 60 seconds.",
      "Passes on the first or second try: no stock footage, no AI scenes.",
    ],
    example: "Selfie video in your kitchen: you open the client's product, use it once, say one honest thing you liked, show their name and link at the end.",
  },
  "SFA-01": {
    checklist: [
      "One production-quality AI video with your account's own consistent character, posted on your assigned account.",
      "The call to action points to the Dear Claire app.",
      "A short note of the replies and engagement you did on that account that week.",
    ],
    example: "Character 'Ada' tells a 40-second story about a friend who kept a secret diary, ends with \"Write yours anonymously on Dear Claire\". Posted Tuesday, 15 replies answered by Sunday.",
  },
  // ---------- Sales & field ----------
  "SAL-01": {
    outreach: true,
    checklist: [
      "A real two-way talk with the owner or manager (walk-in, call or one-to-one WhatsApp). No reply = not counted yet.",
      "Logged: name, type, area, owner, WhatsApp, how reached, their need in their own words, service shown, registered yes or no.",
      "Proof: a chat screenshot showing their reply, or a shopfront photo (asked first) plus their number. New businesses only.",
    ],
    example: "Walk-in: \"Good morning, I'm Chika from Tech Faculty.\" Log: \"Ada's Salon, Nnewi (Edo-Ezemewi Rd), owner Ada, 0803..., walk-in. Need: 'customers can't find my place'. Showed Google Business Profile ₦15,000 with FIRST20, left our WhatsApp 0806 859 7140, thetechfaculty@gmail.com and techfaculty.ng/services/google-business-profile-setup. Registered: yes. Photo: shopfront.\"",
  },
  "SAL-02": {
    checklist: [
      "Real local businesses with weak Google profiles: 0 to 4 reviews, no photos or no phone.",
      "Each row: name, type, area, working phone, the gap, and a Maps place link (not a search link).",
      "Not already in our list, each business once, in a Google Sheet anyone with the link can view.",
    ],
    example: "\"Chika Pharmacy | pharmacy | Nkpor | 0806... | 2 reviews, no photos | maps.app.goo.gl/...\"",
  },
  "SAL-03": {
    outreach: true,
    checklist: [
      "Real people who sign up on techfaculty.ng and name you under 'Who invited you?'.",
      "No fake or duplicate accounts. We check every sign-up.",
      "Send us their first names so we can match them.",
    ],
    example: "\"Invited this week: Ifeoma, Tunde, Grace (my classmates). All named me when they signed up.\"",
  },
  "SAL-04": {
    outreach: true,
    checklist: [
      "Every lead on your list called or voice-noted with our script.",
      "Logged for each: reached or not, interest, next step.",
      "Proof the call happened: a call-log screenshot (or recording, with their consent).",
    ],
    example: "\"Lead 4, Mr Obi: reached 10:40, interested in the Cybersecurity class, asked for the price list, next step: send WhatsApp list today.\"",
  },
  "SAL-05": {
    outreach: true,
    checklist: [
      "Real students who sign up on techfaculty.ng with your link or name you as who invited them.",
      "No fake or repeat accounts.",
      "Send their first names so we can match them.",
    ],
    example: "\"10 sign-ups from my ND2 class at Federal Poly Oko, all with my link. Names: ...\"",
  },
  "SAL-06": {
    outreach: true,
    checklist: [
      "The business registers on techfaculty.ng/business with your own business link.",
      "Its WhatsApp number and what it needs are filled in, and the owner confirms when we message.",
      "New businesses only. Numbers already in our list never count.",
    ],
    example: "\"Registered today: Ada's Salon (needs Google listing), Obi Phones (needs flyers). Both used my link.\"",
  },
  "SAL-07": {
    outreach: true,
    checklist: [
      "The owner claims their account with the claim link from your list.",
      "Contacted one by one (walk-in, call or WhatsApp), never in bulk.",
      "Send us the business names you got to claim.",
    ],
    example: "\"Claimed: Emeka Motors and Joy Kitchen (both walk-ins on Monday).\"",
  },
  "SAL-10": {
    outreach: true,
    checklist: [
      "The business came through your link, your claim list or a conversation you logged.",
      "They paid Tech Faculty on the site or our WhatsApp. You never collect money.",
      "Tell us the business name and what they ordered.",
    ],
    example: "\"Ada's Salon paid for Google Business Profile Setup with FIRST20 on the site. Logged as my SAL-01 on 2 Dec.\"",
  },
  "SAL-11": {
    outreach: true,
    checklist: [
      "The pack matches the business type (salon, shop, restaurant, school or clinic).",
      "Paid on techfaculty.ng/services/bundles or our WhatsApp, with the business tagged to you.",
      "Tell us the business name and the pack.",
    ],
    example: "\"Joy Kitchen bought the Restaurant starter pack (₦30,000) on the site, named me.\"",
  },
  "SAL-12": {
    outreach: true,
    checklist: [
      "Tell us the market and city the day before.",
      "20 conversations in one place on one day, each with a shopfront photo (asked first) and a number.",
      "Send the full log the same evening.",
    ],
    example: "\"Main Market Onitsha, Line 4, Sat 5 Dec: 20 shops logged, 6 registered on my link. Log + 20 photos attached.\"",
  },
  "SAL-13": {
    outreach: true,
    checklist: [
      "A before screenshot of their weak Google listing (no photos, no phone, few reviews).",
      "The owner pays for the setup on " + GBP + " or our WhatsApp.",
      "Send the business name and your before screenshot.",
    ],
    example: "\"Chika Pharmacy: listing had no photos and 2 reviews (screenshot). Owner paid ₦12,000 with FIRST20 today.\"",
  },
  "SAL-14": {
    outreach: true,
    checklist: [
      "The buyer pays Tech Faculty (site or our WhatsApp). You never collect money.",
      "The buyer writes your name under 'Referred by'.",
      "Tell us the buyer's first name and city.",
    ],
    example: "\"Sold 1 power bank: buyer Emeka, Enugu, ordered on WhatsApp and named me.\"",
  },
  "SAL-17": {
    outreach: true,
    checklist: [
      "Talked as yourself to a brand, distributor, startup or agency, and showed the right service with its price and FIRST20.",
      "Logged like SAL-01, plus which service you showed.",
      "Never offer anything free, and never sell follows, likes or reviews.",
    ],
    example: "\"Spoke to the sales lead at a drinks distributor in Onitsha: showed Retail Shelf Audit ₦7,500 per 5 stores. Wants a quote for 20 stores. Logged.\"",
  },
  "FLD-02": {
    checklist: [
      "Every item on the client checklist answered.",
      "Dated photos or a receipt where allowed, with times and names noted honestly.",
      "Nothing guessed or invented.",
    ],
    example: "\"Mystery shop, client pharmacy, Awka, 11:20: greeted in 1 minute, price of Panadol ₦600 matched the list, receipt photo attached.\"",
  },
  // ---------- Admin & VA ----------
  "ADM-01": {
    checklist: [
      "Built from the brief, in a Google Sheet from your own account.",
      "A source link for every row.",
      "Complete: no blank required columns, nothing made up.",
    ],
    example: "\"Competitor prices, Google setup in Lagos: 15 providers, columns name, price, what's included, source link.\"",
  },
  "ADM-02": {
    checklist: [
      "No duplicates left, and phone numbers in one format (0803 123 4567).",
      "Blanks filled only where you could verify them. Nothing invented.",
      "A short change note: rows removed, fields filled.",
    ],
    example: "\"Removed 14 duplicates, fixed 32 phone formats, filled 9 areas from Google Maps. 186 rows left.\"",
  },
  "ADM-04": {
    checklist: [
      "Every price has a working store link or a dated photo you took in a real shop or market.",
      "Columns as in our master sheet: model, variant, condition, price, source, date.",
      "Paid prices are from dated in-shop photos. Prices copied from online stores count for free entry only.",
    ],
    example: "\"iPhone 13 | 128GB | UK used | ₦520,000 | Computer Village, Shop 14 photo | 5 Dec\"",
  },
  // ---------- Writing & social ----------
  "WRI-01": {
    checklist: [
      "All 3 posts are about ONE service from techfaculty.ng/services, with its real price and exact link.",
      "Each post has a hook line, the caption, the link and #ad, plus a 2-line short version for WhatsApp status.",
      "Your own words: no copy-paste from the site or a chatbot, no income promises, no false claims.",
    ],
    example:
      "Hook: \"Your shop is open. Is it on Google?\" Caption: \"Most people search before they walk in. If your business is not on Google Maps, they walk into the shop next door. We set up your Google Business Profile with photos, hours and your phone number from ₦15,000. " + GBP + " #ad\" Status version: \"Not on Google Maps yet? We set you up from ₦15,000. " + GBP + "\"",
  },
  "WRI-02": {
    checklist: [
      "Posted on your WhatsApp status and one page with 1,000+ followers (send a follower screenshot once).",
      "Your own code in the caption or link, with our caption and #ad.",
      "A screenshot of the post, then the views 12 hours later.",
    ],
    example: "\"Posted the Google Maps flyer on my status and my 3,400-follower Facebook page with code ADA12. 12-hour views: 214 status, 1,100 page.\"",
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
  // ---------- Community & moderation ----------
  "COM-01": {
    checklist: [
      "Real questions asked by other members, not by you or friends you asked to post.",
      "Kind answers with the correct fee or page link from techfaculty.ng.",
      "The links to all your replies in one message.",
    ],
    example: "Q: \"How much is the cybersecurity class?\" A: \"The online class is ₦120,000. All details are on techfaculty.ng/courses, and you can ask the team here.\"",
  },
  "COM-02": {
    checklist: [
      "Liked and left a thoughtful comment on 3 recent posts on our socials. Say something specific, not just \"nice\".",
      "Shared 1 of our posts into a real group chat you belong to.",
      "Screenshots of each action from your own phone. No follows needed.",
    ],
    example: "Comment on our Google Maps post: \"My aunty's shop got 3 new customers after she put photos on Google. People really check Maps first.\" Then shared it in your church WhatsApp group.",
  },
  "COM-03": {
    checklist: [
      "Installs through your own ambassador link, on real phones of people who will use the app.",
      "No self-installs, no asking for reviews.",
      "Only installs kept and used on 3 separate days are paid. Send first names as a backup.",
    ],
    example: "\"3 installs of Dear Claire this week: my sister Chioma, my friends Uche and Bola. Screenshots attached.\"",
  },
  "COM-04": {
    checklist: [
      "People who installed through your link open the app on at least 4 of 7 days.",
      "Help them use it. Never use their phones yourself.",
      "A short weekly note with any streak screenshots.",
    ],
    example: "\"This week 5 of my installs opened Eavesdrop 4+ days. Uche joined Sunday's live call.\"",
  },
  // ---------- AI data ----------
  "AID-00": {
    checklist: [
      "Done alone, in one sitting, following the guideline we send.",
      "Your own work. AI or another person's work is a fail.",
      "Pass mark is 90%. Miss it and you can retake once after 7 days.",
    ],
    example: "10 minutes of Igbo audio typed word for word, unclear parts marked [inaudible 02:14], timings every 30 seconds.",
  },
  "AID-01": {
    checklist: [
      "Every word typed as spoken, to the client style guide, with timings.",
      "Unclear parts marked the way the guide says. Nothing guessed.",
      "Client audio never saved on your phone or shared.",
    ],
    example: "A 1-hour Igbo market interview typed and timed in about 3 to 4 working hours, passing the hidden checks at 96%.",
  },
  "AID-02": {
    checklist: [
      "Faithful meaning in natural English. Nothing left out.",
      "Names, places and numbers kept exactly.",
      "No unchecked machine translation.",
    ],
    example: "\"O na-ere ihe n'ahia Nkwo\" becomes \"She sells at Nkwo market\", not \"She is selling thing at market of Nkwo\".",
  },
  "AID-03": {
    checklist: [
      "A score and a one- or two-line reason for every item.",
      "Ideal answers written by you, not by an AI.",
      "Anything unsafe or wrong about Nigeria is flagged.",
    ],
    example: "\"Answer B is better: A says the Second Niger Bridge is in Lagos. It links Onitsha and Asaba. Score 2/5 for A.\"",
  },
  "AID-04": {
    checklist: [
      "Clear audio from a quiet room, every prompt read exactly as the brief says.",
      "A signed consent form for every speaker other than you.",
      "Nothing reused or invented, in a Drive folder anyone with the link can view.",
    ],
    example: "\"50 Pidgin prompts recorded on my phone in a quiet room, files named prompt-01 to prompt-50, my consent form attached.\"",
  },
  "AID-05": {
    checklist: [
      "At least 10% of the batch re-checked against the gold answers, sampled the way the QA sheet says.",
      "A clear note a talent can act on for every error.",
      "Batch error rate reported, and anyone under 90% named.",
    ],
    example: "\"Batch 7: checked 30 of 300, 2 errors (93%). Talent T4 at 85%: wrong speaker labels, sent back with notes.\"",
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
