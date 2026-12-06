/**
 * Pay-per-task services for small businesses (/services) and the matching
 * pay-per-task side hustles for talent (/side-hustles).
 *
 * Every service is one of two task sizes (Bill, 12 Nov 2026):
 * - small: talent earns ₦5,000 per task
 * - big:   talent earns ₦10,000 per task (genuinely big tasks only)
 * Testing & QA is always small: ₦5,000 per tester task, 3 days of use plus
 * screenshots and a written report (Bill, 20 Nov 2026).
 * The business price is set per tier below; a service can override it when one
 * order is a bundle of several tasks (e.g. a pen test). Weekly earning caps are
 * internal and deliberately not shown on any page.
 *
 * To change prices, edit PRICE_TIERS or a service's `businessFrom`, then run
 * `bunx tsx scripts/generate-service-prices.ts` so pay-now checkout charges the same.
 * To add a service, append to SERVICES with a unique slug and an existing category.
 */

export type TaskSize = "small" | "big";

export const PRICE_TIERS: Record<
  TaskSize,
  { businessFrom: number; talentPay: number }
> = {
  small: { businessFrom: 7_500, talentPay: 5_000 },
  big: { businessFrom: 15_000, talentPay: 10_000 },
};

/** Openings per side hustle; shown on the talent side. */
export const OPENINGS_PER_SERVICE = 50;

/** The public label (Bill, 29 Nov 2026): pages, llms.txt and the blog say "107" even as the
 * internal list grows. Use SERVICES.length for real counts (prices, tests, MCP totals). */
export const PUBLIC_SERVICE_COUNT = 107;

/** Services no promo code may discount (Bill, 1 Dec 2026: app publishing never below N50,000).
 * Mirrored in supabase/functions/create-service-checkout. */
export const NO_DISCOUNT_SERVICES = new Set(["app-store-publishing"]);

export type ServiceCategory = {
  slug: string;
  name: string;
  /** One line for cards and the hub hero. */
  tagline: string;
  /** ~60 words for the category hub page. */
  intro: string;
  /** Blog post that introduces the category. */
  blogSlug: string;
};

export type Service = {
  slug: string;
  name: string;
  category: string;
  size: TaskSize;
  /** What one task is, e.g. "per video". */
  unit: string;
  /** Overrides the tier price when one order bundles several tasks. */
  businessFrom?: number;
  summary: string;
  /** Who usually orders it. */
  forWho: string;
  deliverables: string[];
  turnaround: string;
  /** Search phrases this page targets (Nigerian intent). */
  keywords: string[];
  faqs: { q: string; a: string }[];
  /** Talent side: the side hustle title and what a worker needs. */
  hustleTitle: string;
  hustleNeeds: string[];
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    slug: "content-creative",
    name: "Content & Creative",
    tagline: "Videos, designs and photos for your business, paid per piece.",
    intro:
      "Get AI videos, short-form edits, flyers, logos and product photos without hiring a designer or video editor full time. Send a brief, we assign a vetted Tech Faculty creator, and you pay per piece delivered. Order one video this week and ten next week: no retainer, no contract.",
    blogSlug: "hire-video-editor-nigeria-pay-per-video",
  },
  {
    slug: "marketing-social-media",
    name: "Marketing & Social Media",
    tagline:
      "Social media, SEO articles and WhatsApp marketing, paid per task.",
    intro:
      "Keep your business visible online without a marketing hire. We run your social pages week by week, write SEO articles, set up your Google Business Profile and WhatsApp catalogue, and audit your search ranking. Every job is a fixed task with a fixed price, done by trained Tech Faculty talent.",
    blogSlug: "social-media-management-small-business-nigeria",
  },
  {
    slug: "field-sales",
    name: "Field Sales & Reps",
    tagline: "Door-to-door marketing, flyers, leads and surveys on the ground.",
    intro:
      "Need people on the street? Our field reps visit shops, share flyers, collect leads and run market surveys in your city, and you pay per batch of visits or responses. It is the same rep network we use for our own products, so every visit is logged and checked.",
    blogSlug: "door-to-door-marketing-reps-nigeria",
  },
  {
    slug: "web-development",
    name: "Web & Development",
    tagline: "Website reviews, fixes, landing pages and data work, per task.",
    intro:
      "Small tech jobs should not need a developer on payroll. We review your website, fix bugs, build landing pages with modern AI tools, update WordPress sites and clean up spreadsheets and data, all priced per task. One-off or every week, you only pay for what is delivered.",
    blogSlug: "hire-developer-one-time-job-nigeria",
  },
  {
    slug: "testing-qa",
    name: "Testing & QA",
    tagline:
      "Real people test your app, website or service before customers do.",
    intro:
      "Find the problems before your customers do. Tech Faculty testers try your app, website or service on real Nigerian phones and networks, write clear bug reports and tell you what confused them. Pay per test session, per release or per group of testers.",
    blogSlug: "app-testing-services-nigeria",
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    tagline:
      "Security checks, pen tests and staff training for small businesses.",
    intro:
      "Hackers target small Nigerian businesses because they are easy. Our cybersecurity team scans your website, tests your web app, secures your business email and Wi-Fi, locks down social accounts and trains staff to spot scams. Fixed-price tasks, with a plain-English report every time.",
    blogSlug: "cybersecurity-services-small-business-nigeria",
  },
  {
    slug: "ai-automation",
    name: "AI & Automation",
    tagline:
      "AI assistants, chatbots and automations that save your team hours.",
    intro:
      "Put AI to work in your business without a tech team. We set up AI assistants, chatbots, document and invoice automations, AI-written product descriptions and simple workflows that connect your forms, sheets and WhatsApp. Each setup is a fixed task, built and tested by trained Tech Faculty talent.",
    blogSlug: "ai-automation-services-small-business-nigeria",
  },
  {
    slug: "admin-support",
    name: "Admin & Virtual Assistance",
    tagline:
      "Virtual assistants, customer support, transcription and research, per task.",
    intro:
      "Hand off the small admin jobs that eat your day: customer replies, inbox clean-up, transcription, research, bookkeeping entries, CV screening and more. A vetted Tech Faculty virtual assistant does each task, and you pay per task or per hour block, with no retainer or long-term contract.",
    blogSlug: "virtual-assistant-services-nigeria-pay-per-task",
  },
];

const s = (x: Service) => x;

export const SERVICES: Service[] = [
  // ---------- Content & Creative ----------
  s({
    slug: "ai-video-creation",
    name: "AI Video Creation",
    category: "content-creative",
    size: "small",
    unit: "per video",
    summary:
      "Short AI-generated videos for ads, product launches, WhatsApp status and social media, with voiceover, captions and your logo.",
    forWho:
      "Shops, brands, schools, churches and online sellers who need regular video content.",
    deliverables: [
      "One 15 to 60 second video",
      "AI voiceover or music",
      "Captions and your logo",
      "Vertical and square versions",
      "One round of changes",
    ],
    turnaround: "2 working days",
    keywords: [
      "AI video creation Nigeria",
      "AI video ads for business",
      "AI video maker for small business",
      "pay per video",
    ],
    faqs: [
      {
        q: "Do I need to send footage?",
        a: "No. Send your product photos, logo and what the video should say. The creator builds the video with AI tools and stock footage.",
      },
      {
        q: "Can I order videos every week?",
        a: "Yes. Most clients set up a WhatsApp or Tech Faculty Work channel with us and order one or more videos a week, paying per video.",
      },
    ],
    hustleTitle: "AI Video Creator",
    hustleNeeds: [
      "Comfortable with AI video tools (CapCut, Canva, HeyGen or similar)",
      "A sample video you made",
      "A laptop or good smartphone",
    ],
  }),
  s({
    slug: "short-form-video-editing",
    name: "Short-Form Video Editing (Reels & TikTok)",
    category: "content-creative",
    size: "small",
    unit: "per video",
    summary:
      "Turn your raw clips into scroll-stopping Reels, TikToks and YouTube Shorts with cuts, captions, music and hooks.",
    forWho:
      "Business owners, creators and brands who film but don't have time to edit.",
    deliverables: [
      "One edited video up to 90 seconds",
      "Captions and on-screen text",
      "Music and transitions",
      "Cover image",
      "One round of changes",
    ],
    turnaround: "1 to 2 working days",
    keywords: [
      "video editor Nigeria",
      "hire video editor Lagos",
      "reels editing service",
      "TikTok video editing Nigeria",
    ],
    faqs: [
      {
        q: "How do I send my clips?",
        a: "Share a Google Drive or WhatsApp link after you send your brief. We send the edited video back the same way.",
      },
      {
        q: "Can you edit long YouTube videos?",
        a: "Yes, as a big task. Mention the length in your brief and we price it before work starts.",
      },
    ],
    hustleTitle: "Short-Form Video Editor",
    hustleNeeds: [
      "Experience with CapCut, Premiere Pro or similar",
      "Two sample edits",
      "Reliable internet for uploads",
    ],
  }),
  s({
    slug: "flyer-graphic-design",
    name: "Flyer & Social Media Graphic Design",
    category: "content-creative",
    size: "small",
    unit: "per design",
    summary:
      "Professional flyers, price lists, banners and social media graphics for promos, events and announcements.",
    forWho:
      "Shops, events, schools and service businesses that post promos every week.",
    deliverables: [
      "One design in your brand colours",
      "Print and social sizes",
      "Editable source on request",
      "Two rounds of changes",
    ],
    turnaround: "1 working day",
    keywords: [
      "graphic designer Nigeria",
      "flyer design Nigeria",
      "social media design service",
      "cheap flyer design Lagos",
    ],
    faqs: [
      {
        q: "Can you print the flyers too?",
        a: "We deliver print-ready files. Our field team can also share printed flyers for you through the flyer distribution service.",
      },
    ],
    hustleTitle: "Flyer & Social Graphic Designer",
    hustleNeeds: [
      "Canva, Photoshop or Figma skills",
      "Three portfolio samples",
    ],
  }),
  s({
    slug: "logo-brand-kit-design",
    name: "Logo & Brand Kit Design",
    category: "content-creative",
    size: "big",
    unit: "per brand kit",
    summary:
      "A clean logo with colours, fonts and social media profile images so your business looks the same everywhere.",
    forWho:
      "New businesses, rebrands and side businesses going online for the first time.",
    deliverables: [
      "Three logo concepts, one final",
      "Colour and font guide",
      "Social profile and cover images",
      "PNG, SVG and PDF files",
    ],
    turnaround: "4 working days",
    keywords: [
      "logo design Nigeria",
      "brand identity design Nigeria",
      "affordable logo designer",
      "business logo design Lagos",
    ],
    faqs: [
      {
        q: "Do I own the logo?",
        a: "Yes. Once paid, full rights to the final logo and files are yours.",
      },
    ],
    hustleTitle: "Logo & Brand Designer",
    hustleNeeds: ["Brand or logo portfolio", "Illustrator, Figma or similar"],
  }),
  s({
    slug: "product-photo-editing",
    name: "Product Photo Editing",
    category: "content-creative",
    size: "small",
    unit: "per 10 photos",
    summary:
      "Clean white or styled backgrounds, colour correction and resizing so your products look ready for Instagram, Jumia or your website.",
    forWho: "Online sellers, boutiques, restaurants and e-commerce stores.",
    deliverables: [
      "10 edited product photos",
      "Background removal or replacement",
      "Colour and light correction",
      "Sizes for social and marketplaces",
    ],
    turnaround: "1 working day",
    keywords: [
      "product photo editing Nigeria",
      "background removal service",
      "e-commerce photo editing",
      "Jumia product photos",
    ],
    faqs: [
      {
        q: "Can I take the photos with my phone?",
        a: "Yes. Good light helps, but our editors work with phone photos every day.",
      },
    ],
    hustleTitle: "Product Photo Editor",
    hustleNeeds: [
      "Photoshop, Lightroom or AI photo tools",
      "Before-and-after samples",
    ],
  }),

  // ---------- Marketing & Social Media ----------
  s({
    slug: "social-media-management",
    name: "Social Media Management (Weekly)",
    category: "marketing-social-media",
    size: "big",
    unit: "per week per platform",
    summary:
      "We plan, design and post your content for the week, reply to comments and send you a short report. You keep full control of your accounts.",
    forWho:
      "Businesses that know they should post daily but never find the time.",
    deliverables: [
      "5 posts for the week",
      "Captions and hashtags",
      "Comment replies on weekdays",
      "Weekly results report",
    ],
    turnaround: "Starts within 3 working days",
    keywords: [
      "social media manager Nigeria",
      "social media management for small business",
      "Instagram manager Lagos",
      "hire social media manager Nigeria",
    ],
    faqs: [
      {
        q: "Do I have to give you my password?",
        a: "No. Where the platform allows it (Meta Business Suite, for example) you add our manager as a team member, and you can remove them any time.",
      },
      {
        q: "Can I stop any week?",
        a: "Yes. You pay week by week. There is no monthly contract.",
      },
    ],
    hustleTitle: "Social Media Manager (Weekly)",
    hustleNeeds: [
      "Experience running a business page",
      "Canva and scheduling tools",
      "Good written English",
    ],
  }),
  s({
    // Bill, 6 Dec 2026: every paid client gets some free engagement, plus a very cheap weekly add-on.
    // Engagement means likes, thoughtful comments, shares and reposts by real talents. Never follows.
    slug: "social-media-engagement",
    name: "Social Media Engagement (Weekly)",
    category: "marketing-social-media",
    size: "small",
    unit: "per week, all your socials",
    summary:
      "Real Nigerian people like, comment on, share and repost your posts every week on Instagram, Facebook, TikTok, X and LinkedIn, so new posts get noticed instead of sitting at zero.",
    forWho:
      "Our paid clients and any business, church, school or creator whose posts get few reactions.",
    deliverables: [
      "Up to 50 engagements a week across all your socials",
      "Thoughtful comments written for each post, no bots or copy-paste",
      "Shares to relevant WhatsApp and Facebook groups and reposts",
      "Short weekly note of what was done",
    ],
    turnaround: "Starts within 2 working days",
    keywords: [
      "social media engagement Nigeria",
      "real Instagram comments Nigeria",
      "boost post engagement Nigeria",
      "affordable social media engagement",
    ],
    faqs: [
      {
        q: "Is it free for existing clients?",
        a: "Yes, in part. Every paid order comes with 10 free engagements on your socials. The weekly plan is for steady engagement on every post.",
      },
      {
        q: "Are these real people or bots?",
        a: "Real people. Tech Faculty talents engage from their own accounts and write their own comments. We never use bots, bought accounts or fake reviews.",
      },
      {
        q: "Do you sell followers?",
        a: "No. We like, comment, share and repost. We do not sell or force follows.",
      },
      {
        q: "Can I stop any week?",
        a: "Yes. You pay week by week. There is no monthly contract.",
      },
    ],
    hustleTitle: "Engagement Crew (Client Socials)",
    hustleNeeds: [
      "Active personal accounts on at least two social platforms",
      "Writes short, genuine comments in good English",
    ],
  }),
  s({
    slug: "social-media-content-pack",
    name: "Social Media Content Pack",
    category: "marketing-social-media",
    size: "small",
    unit: "per pack of 3 posts",
    summary:
      "Three ready-to-post designs with captions, for when you post yourself but need help with what to post.",
    forWho: "Business owners who manage their own pages.",
    deliverables: [
      "3 post designs",
      "Captions and hashtags",
      "Suggested posting times",
    ],
    turnaround: "1 working day",
    keywords: [
      "social media content creation Nigeria",
      "Instagram posts for business",
      "content creator for small business",
    ],
    faqs: [
      {
        q: "Is this different from social media management?",
        a: "Yes. Here you get the posts and post them yourself. With management, we post and reply for you.",
      },
    ],
    hustleTitle: "Social Media Content Creator",
    hustleNeeds: ["Canva skills", "Caption writing samples"],
  }),
  s({
    slug: "seo-blog-articles",
    name: "SEO Blog Articles",
    category: "marketing-social-media",
    size: "small",
    unit: "per article (up to 1,000 words)",
    summary:
      "Well-researched articles written for Google and real readers, aimed at what your customers search for.",
    forWho:
      "Businesses with a website or blog that want more visitors from Google.",
    deliverables: [
      "One original article",
      "Keyword and title research",
      "Headings, meta description and internal links",
      "One round of edits",
    ],
    turnaround: "2 working days",
    keywords: [
      "SEO content writer Nigeria",
      "blog writing service Nigeria",
      "article writer for business",
      "SEO articles Nigeria",
    ],
    faqs: [
      {
        q: "Is the article written by AI?",
        a: "Writers may use AI for research, but every article is written, fact-checked and edited by a person.",
      },
    ],
    hustleTitle: "SEO Article Writer",
    hustleNeeds: [
      "Strong written English",
      "Two published or sample articles",
      "Basic SEO knowledge",
    ],
  }),
  s({
    slug: "google-business-profile-setup",
    name: "Google Business Profile Setup",
    category: "marketing-social-media",
    size: "big",
    unit: "per business",
    summary:
      "Get your business on Google Maps and Search with photos, hours, services and the first steps to collecting honest customer reviews.",
    forWho:
      "Shops, salons, clinics, schools and any business customers search for nearby.",
    deliverables: [
      "Profile created or fixed and verified",
      "Photos, hours, services and description",
      "Review link and QR code for your counter",
      "Short how-to for posting updates",
    ],
    turnaround: "3 working days (Google verification can take longer)",
    keywords: [
      "Google Business Profile setup Nigeria",
      "get my business on Google Maps",
      "Google My Business Nigeria",
      "local SEO Nigeria",
    ],
    faqs: [
      {
        q: "Do you post fake reviews?",
        a: "Never. We give you a review link and QR code so real customers can leave reviews.",
      },
    ],
    hustleTitle: "Google Business Profile Specialist",
    hustleNeeds: [
      "Has set up a Google Business Profile before",
      "Smartphone for photos on site visits",
    ],
  }),
  s({
    slug: "whatsapp-business-catalogue-setup",
    name: "WhatsApp Business Catalogue & Broadcast Setup",
    category: "marketing-social-media",
    size: "big",
    unit: "per business",
    summary:
      "Your products and prices in a WhatsApp catalogue, quick replies, labels and a broadcast list so you can sell where your customers already chat.",
    forWho: "Sellers who take orders on WhatsApp.",
    deliverables: [
      "Catalogue with up to 30 products",
      "Greeting, away and quick replies",
      "Customer labels",
      "Broadcast list and first message",
    ],
    turnaround: "2 working days",
    keywords: [
      "WhatsApp Business setup Nigeria",
      "WhatsApp catalogue setup",
      "WhatsApp marketing for small business",
    ],
    faqs: [
      {
        q: "Can WhatsApp reply to customers automatically?",
        a: "Yes. For a full AI assistant that replies, books and takes orders, see our sister service Aboutbot at aboutbot.dev.",
      },
    ],
    hustleTitle: "WhatsApp Business Setup Assistant",
    hustleNeeds: [
      "Knows WhatsApp Business well",
      "Neat with product photos and prices",
    ],
  }),
  s({
    slug: "seo-audit",
    name: "SEO Audit & Keyword Plan",
    category: "marketing-social-media",
    size: "big",
    unit: "per website",
    summary:
      "Find out why your website is not showing on Google, with a fix list in plain English and the keywords your customers actually search.",
    forWho: "Any business with a website that gets few visitors.",
    deliverables: [
      "Technical and on-page SEO check",
      "Top 20 keyword opportunities",
      "Competitor snapshot",
      "Prioritised fix list",
    ],
    turnaround: "3 working days",
    keywords: [
      "SEO audit Nigeria",
      "SEO expert Nigeria",
      "why is my website not on Google",
      "SEO services Lagos",
    ],
    faqs: [
      {
        q: "Will you fix the problems too?",
        a: "We can. Fixes are ordered as separate tasks, so you choose what to do first.",
      },
    ],
    hustleTitle: "SEO Analyst",
    hustleNeeds: [
      "Search Console and keyword tool experience",
      "A sample audit",
    ],
  }),

  // ---------- Field Sales & Reps ----------
  s({
    slug: "door-to-door-marketing",
    name: "Door-to-Door Marketing Reps",
    category: "field-sales",
    size: "big",
    unit: "per batch of 20 business visits",
    summary:
      "Trained reps visit shops and offices in your target area, present your product, share materials and log every contact.",
    forWho:
      "Product and service businesses selling to shops, offices and SMEs.",
    deliverables: [
      "20 logged visits with business name and contact",
      "Interest level for each visit",
      "Photos as proof of visit",
      "Short summary of objections heard",
    ],
    turnaround: "3 to 5 working days per batch",
    keywords: [
      "door to door marketing Nigeria",
      "field sales reps Nigeria",
      "hire sales rep Lagos",
      "marketing reps for small business",
    ],
    faqs: [
      {
        q: "Which cities do you cover?",
        a: "Anambra (Nnewi, Onitsha, Awka) first, then Lagos, Abuja and other cities where we have reps. Tell us your area in the brief.",
      },
    ],
    hustleTitle: "Field Marketing Rep (Door to Door)",
    hustleNeeds: [
      "Lives in the target city",
      "Confident talking to shop owners",
      "Smartphone with WhatsApp",
    ],
  }),
  s({
    slug: "flyer-distribution",
    name: "Flyer Distribution",
    category: "field-sales",
    size: "small",
    unit: "per 300 flyers",
    summary:
      "Your flyers handed out by hand in markets, campuses, estates and busy streets, with photo proof from each location.",
    forWho:
      "Shops, schools, events, churches and new businesses opening nearby.",
    deliverables: [
      "300 flyers handed out",
      "Locations and times logged",
      "Photo proof",
    ],
    turnaround: "2 working days",
    keywords: [
      "flyer distribution Nigeria",
      "flyer distribution Lagos",
      "hand out flyers service",
    ],
    faqs: [
      {
        q: "Do you print the flyers?",
        a: "You can send printed flyers, or order the design from us and print with your usual printer.",
      },
    ],
    hustleTitle: "Flyer Distributor",
    hustleNeeds: ["Lives in the target area", "Smartphone for photo proof"],
  }),
  s({
    slug: "lead-generation",
    name: "Lead Generation (Verified Contacts)",
    category: "field-sales",
    size: "big",
    unit: "per 50 verified leads",
    summary:
      "A list of real businesses or people who match your target customer, with checked phone numbers and notes, collected online or on the ground.",
    forWho:
      "B2B sellers, agencies, schools and anyone who needs prospects to call.",
    deliverables: [
      "50 leads in a Google Sheet",
      "Name, business, phone, area and source",
      "Numbers checked on WhatsApp",
      "Notes on fit",
    ],
    turnaround: "3 working days",
    keywords: [
      "lead generation Nigeria",
      "B2B leads Nigeria",
      "business contact list Nigeria",
      "sales leads Lagos",
    ],
    faqs: [
      {
        q: "Do you buy or scrape data?",
        a: "No bought lists. Leads come from public business listings and on-the-ground visits, and only contacts that consent are messaged.",
      },
    ],
    hustleTitle: "Lead Researcher",
    hustleNeeds: [
      "Good with Google Maps and spreadsheets",
      "Careful with details",
    ],
  }),
  s({
    // Bill, 6 Dec 2026: sell warm leads beside verified contacts, and charge well. A warm lead is only
    // counted (and paid to the lead generator) once the contact has replied to us at least once.
    slug: "warm-leads",
    name: "Warm Leads (Contacts Who Replied)",
    category: "field-sales",
    size: "big",
    unit: "per 25 warm leads",
    businessFrom: 50_000,
    summary:
      "Prospects in your target market who have already replied to us and shown interest, handed over with the conversation so far, so your team calls people who expect to hear from you.",
    forWho:
      "Hospitals, clinics, agencies, B2B sellers and schools that want conversations, not just contact lists.",
    deliverables: [
      "25 contacts who replied at least once",
      "Name, business, phone, area and what they said",
      "Screenshot or note of each reply",
      "Interest level flagged (hot or warm)",
    ],
    turnaround: "5 to 10 working days",
    keywords: [
      "warm leads Nigeria",
      "qualified leads Nigeria",
      "B2B lead generation Nigeria",
      "verified sales leads",
    ],
    faqs: [
      {
        q: "What counts as a warm lead?",
        a: "Only a contact who has replied to our message at least once and is open to hearing from you. Contacts who never reply are not counted or charged.",
      },
      {
        q: "How is it paid?",
        a: "A deposit starts the work, and the balance is paid as replied leads are delivered. For a large target, start with a first batch.",
      },
      {
        q: "Do you message people without consent?",
        a: "No bought lists. We reach businesses through public listings and visits, introduce you politely once, and stop for anyone who says no.",
      },
    ],
    hustleTitle: "Lead Generator (Paid Per Reply)",
    hustleNeeds: [
      "Good on WhatsApp and the phone",
      "Polite and honest with prospects",
    ],
  }),
  s({
    slug: "market-survey",
    name: "Market Survey & Customer Research",
    category: "field-sales",
    size: "big",
    unit: "per 50 responses",
    summary:
      "Ask real customers what they think. Our reps run your questionnaire in person or by phone and give you clean results.",
    forWho:
      "Founders testing an idea, brands checking prices, NGOs and schools.",
    deliverables: [
      "50 completed responses",
      "Results in a sheet with charts",
      "Key findings summary",
    ],
    turnaround: "5 working days",
    keywords: [
      "market research Nigeria",
      "survey data collection Nigeria",
      "customer research for startups",
    ],
    faqs: [
      {
        q: "Can you write the questions?",
        a: "Yes. Tell us what you want to learn and we draft a short questionnaire for your approval.",
      },
    ],
    hustleTitle: "Survey Field Agent",
    hustleNeeds: [
      "Polite and patient with strangers",
      "Smartphone for Google Forms",
    ],
  }),
  s({
    slug: "mystery-shopping",
    name: "Mystery Shopping",
    category: "field-sales",
    size: "small",
    unit: "per visit",
    summary:
      "A trained shopper visits or calls your branch as a normal customer and reports honestly on service, cleanliness, wait time and sales skill.",
    forWho:
      "Shops, restaurants, hotels, pharmacies, banks and multi-branch businesses.",
    deliverables: [
      "One visit or call",
      "Scored checklist",
      "Photos where allowed",
      "Written notes within 24 hours",
    ],
    turnaround: "2 working days",
    keywords: [
      "mystery shopping Nigeria",
      "customer service check",
      "mystery shopper Lagos",
    ],
    faqs: [
      {
        q: "Is the report shared publicly?",
        a: "No. Reports go only to you. This is private feedback, not public reviews.",
      },
    ],
    hustleTitle: "Mystery Shopper",
    hustleNeeds: ["Observant and honest", "Good written English"],
  }),

  // ---------- Web & Development ----------
  s({
    slug: "website-review",
    name: "Quick Website Review",
    category: "web-development",
    size: "small",
    unit: "per website",
    summary:
      "A plain-English review of your website on phone and laptop: speed, broken links, confusing pages and what stops visitors from buying or calling.",
    forWho: "Any business with a website, especially one built a while ago.",
    deliverables: [
      "Phone and desktop check",
      "Speed and broken-link check",
      "Screenshots of problems",
      "Top 10 fixes in order",
    ],
    turnaround: "1 working day",
    keywords: [
      "website review Nigeria",
      "website audit for small business",
      "check my website",
      "website feedback service",
    ],
    faqs: [
      {
        q: "Do I need to give you a login?",
        a: "No. The review uses your public website only.",
      },
    ],
    hustleTitle: "Website Reviewer",
    hustleNeeds: [
      "Understands web basics and UX",
      "Writes clear notes with screenshots",
    ],
  }),
  s({
    slug: "landing-page-build",
    name: "Landing Page Build (AI-Assisted)",
    category: "web-development",
    size: "big",
    unit: "per page",
    businessFrom: 50_000,
    summary:
      "A fast, mobile-friendly one-page website for a product, event or campaign, built with modern AI coding tools and connected to WhatsApp.",
    forWho: "Businesses launching something and needing a page this week.",
    deliverables: [
      "One responsive page",
      "WhatsApp and contact buttons",
      "Basic SEO and analytics",
      "Hosting set up on your domain",
      "One round of changes",
    ],
    turnaround: "3 to 5 working days",
    keywords: [
      "landing page developer Nigeria",
      "vibe coder Nigeria",
      "one page website Nigeria",
      "hire web developer one time job",
    ],
    faqs: [
      {
        q: "What is AI-assisted building?",
        a: "Our developers use AI coding tools (sometimes called vibe coding) to build faster, then check and test everything by hand.",
      },
      {
        q: "Do I need a domain?",
        a: "We can use yours or help you buy one. The domain cost is separate.",
      },
    ],
    hustleTitle: "Landing Page Developer (Vibe Coder)",
    hustleNeeds: [
      "Can ship a responsive page with AI coding tools or code",
      "Live sample pages",
    ],
  }),
  s({
    slug: "website-bug-fix",
    name: "Website Bug Fix",
    category: "web-development",
    size: "big",
    unit: "per bug",
    summary:
      "One broken thing on your website fixed: a form that does not send, a page that breaks on phones, a slow image or a payment button that fails.",
    forWho: "Website owners whose developer is no longer around.",
    deliverables: [
      "Bug found and fixed",
      "Tested on phone and desktop",
      "Note of what changed",
    ],
    turnaround: "1 to 3 working days",
    keywords: [
      "fix my website Nigeria",
      "website developer for small fixes",
      "WordPress fix Nigeria",
      "website maintenance Nigeria",
    ],
    faqs: [
      {
        q: "What if the bug is bigger than one task?",
        a: "We tell you before starting and quote the extra tasks. You approve before we continue.",
      },
    ],
    hustleTitle: "Website Fixer (Freelance Developer)",
    hustleNeeds: [
      "HTML, CSS and JavaScript or WordPress experience",
      "Comfortable debugging other people's code",
    ],
  }),
  s({
    slug: "wordpress-updates",
    name: "WordPress Updates & Content Changes",
    category: "web-development",
    size: "small",
    unit: "per task",
    summary:
      "Small website changes done for you: new prices, new pages, plugin updates, images, text and menus.",
    forWho:
      "Businesses on WordPress, Wix or similar who need small changes often.",
    deliverables: [
      "Requested change made",
      "Backup before changes",
      "Check on phone and desktop",
    ],
    turnaround: "1 working day",
    keywords: [
      "WordPress developer Nigeria",
      "website content update service",
      "WordPress maintenance Nigeria",
    ],
    faqs: [
      {
        q: "Is my login safe?",
        a: "Create a separate account for us and delete it when we finish. We never ask for your hosting password unless the task needs it.",
      },
    ],
    hustleTitle: "WordPress Assistant",
    hustleNeeds: [
      "Comfortable in WordPress admin",
      "Careful, follows instructions",
    ],
  }),
  s({
    slug: "data-entry-spreadsheet",
    name: "Data Entry & Spreadsheet Clean-Up",
    category: "web-development",
    size: "small",
    unit: "per 300 rows",
    summary:
      "Records typed, cleaned and organised in Google Sheets or Excel, ready for reports, invoices or your CRM.",
    forWho:
      "Schools, clinics, shops and offices with records on paper or messy sheets.",
    deliverables: [
      "300 rows entered or cleaned",
      "Consistent formatting",
      "Duplicates flagged",
      "Simple summary tab",
    ],
    turnaround: "2 working days",
    keywords: [
      "data entry services Nigeria",
      "spreadsheet clean up",
      "Excel data entry Lagos",
      "digitise records Nigeria",
    ],
    faqs: [
      {
        q: "Is my data kept private?",
        a: "Yes. Workers only see the sheet for your task, and access is removed when it is done.",
      },
    ],
    hustleTitle: "Data Entry Assistant",
    hustleNeeds: ["Fast, accurate typing", "Google Sheets or Excel"],
  }),
  s({
    slug: "spreadsheet-automation",
    name: "Spreadsheet Dashboard & Automation",
    category: "web-development",
    size: "big",
    unit: "per sheet",
    summary:
      "Turn your sales, stock or school records into a sheet that calculates itself, with a simple dashboard you can read at a glance.",
    forWho: "Owners who track the business in spreadsheets.",
    deliverables: [
      "Formulas and validation",
      "Dashboard tab with charts",
      "Short how-to video",
    ],
    turnaround: "3 working days",
    keywords: [
      "Excel dashboard Nigeria",
      "Google Sheets automation",
      "business dashboard for small business",
      "data analyst for hire Nigeria",
    ],
    faqs: [
      {
        q: "Excel or Google Sheets?",
        a: "Either. Google Sheets is easier to share with staff.",
      },
    ],
    hustleTitle: "Spreadsheet Analyst",
    hustleNeeds: [
      "Advanced formulas (XLOOKUP, QUERY, pivot tables)",
      "A dashboard sample",
    ],
  }),

  // ---------- Testing & QA ----------
  s({
    slug: "mobile-app-testing",
    name: "Mobile App Testing",
    category: "testing-qa",
    size: "small",
    unit: "per tester (3 days of use)",
    summary:
      "A tester uses your Android or iPhone app like a real customer for 3 days, then sends screenshots and a written report of every crash, bug and confusing screen.",
    forWho: "Startups and businesses launching or updating an app.",
    deliverables: [
      "3 days of real use on a Nigerian phone",
      "Screenshots and a written report of what they found",
      "Device and network details",
      "Top 3 user-experience notes",
    ],
    turnaround: "3 to 4 days",
    keywords: [
      "app testing services Nigeria",
      "mobile app tester",
      "QA tester Nigeria",
      "test my app",
    ],
    faqs: [
      {
        q: "Can you test on cheap Android phones?",
        a: "Yes. That is where most Nigerian users are, so we test on low and mid-range phones by default.",
      },
    ],
    hustleTitle: "Mobile App Tester",
    hustleNeeds: [
      "Android or iPhone",
      "Patient and detail-minded",
      "Clear written English",
    ],
  }),
  s({
    slug: "website-usability-testing",
    name: "Website Usability Testing",
    category: "testing-qa",
    size: "small",
    businessFrom: 22500,
    unit: "per round of 3 testers",
    summary:
      "Three people try to complete real tasks on your website (sign up, buy, book) and tell you where they got stuck.",
    forWho: "Businesses whose visitors leave without buying or calling.",
    deliverables: [
      "Three tester reports",
      "Screen recordings where possible",
      "Summary of the biggest blockers",
    ],
    turnaround: "3 working days",
    keywords: [
      "usability testing Nigeria",
      "user testing service",
      "website UX testing",
    ],
    faqs: [
      {
        q: "Who are the testers?",
        a: "Trained Tech Faculty testers who match your customer type as closely as we can.",
      },
    ],
    hustleTitle: "Website Usability Tester",
    hustleNeeds: [
      "Laptop or smartphone",
      "Can record the screen and talk through it",
    ],
  }),
  s({
    slug: "release-regression-testing",
    name: "Release Regression Testing",
    category: "testing-qa",
    size: "small",
    businessFrom: 15000,
    unit: "per release",
    summary:
      "Before you ship an update, testers run through your key flows to make sure nothing that worked before is now broken.",
    forWho: "Teams that release apps or websites often.",
    deliverables: [
      "Checklist of key flows",
      "Pass or fail for each step",
      "Bug reports for failures",
    ],
    turnaround: "1 to 2 working days",
    keywords: [
      "regression testing service",
      "QA testing for startups Nigeria",
      "software testing Nigeria",
    ],
    faqs: [
      {
        q: "Do you write the test checklist?",
        a: "Yes, on the first order. After that we reuse and update it each release.",
      },
    ],
    hustleTitle: "QA Regression Tester",
    hustleNeeds: ["Some software testing experience", "Organised and thorough"],
  }),
  s({
    slug: "user-feedback-interviews",
    name: "User Feedback Interviews",
    category: "testing-qa",
    size: "small",
    businessFrom: 22500,
    unit: "per 3 interviews",
    summary:
      "Short private interviews with people who match your customer, to hear what they really think of your product, price or idea.",
    forWho: "Founders and product teams before a launch or price change.",
    deliverables: [
      "Three 20-minute interviews",
      "Notes and key quotes",
      "Summary of patterns",
    ],
    turnaround: "4 working days",
    keywords: [
      "user research Nigeria",
      "customer interviews service",
      "product feedback Nigeria",
    ],
    faqs: [
      {
        q: "Are these public reviews?",
        a: "No. This is private feedback for you only. We never write or pay for public reviews.",
      },
    ],
    hustleTitle: "User Research Interviewer",
    hustleNeeds: ["Good listener", "Clear note taker"],
  }),
  s({
    slug: "online-service-check",
    name: "Online Service Check",
    category: "testing-qa",
    size: "small",
    unit: "per check",
    summary:
      "We try your online ordering, booking, support chat or payment flow as a customer and report how it went.",
    forWho: "Businesses that sell or book online.",
    deliverables: [
      "One full customer journey",
      "Timings and screenshots",
      "What worked and what did not",
    ],
    turnaround: "1 working day",
    keywords: [
      "customer experience check",
      "online service testing",
      "test my website checkout",
    ],
    faqs: [
      {
        q: "Will you make a real purchase?",
        a: "Only if you ask and cover the purchase cost. Otherwise we stop before payment.",
      },
    ],
    hustleTitle: "Online Service Checker",
    hustleNeeds: ["Smartphone or laptop", "Honest, clear notes"],
  }),

  s({
    slug: "business-online-diagnosis",
    name: "Business Online Diagnosis",
    category: "marketing-social-media",
    size: "big",
    unit: "per business",
    businessFrom: 50_000,
    summary:
      "A full check of why your business is struggling online: Facebook and Instagram pages (including suspensions and restrictions), Google Business Profile, Google Ads and WhatsApp. You get a clear report of what is wrong and a step-by-step fix plan.",
    forWho: "Businesses whose pages keep getting restricted or suspended, or whose online sales have dropped.",
    deliverables: [
      "Review of your Facebook/Instagram pages, Google Business Profile, Google Ads and WhatsApp (through manager access, never your passwords)",
      "Report of what is causing the problems",
      "Step-by-step fix plan with prices for any work you want us to do",
    ],
    turnaround: "3-5 working days after access is shared",
    keywords: [
      "facebook page suspended fix Nigeria",
      "business online audit Nigeria",
      "social media account restricted help",
    ],
    faqs: [
      {
        q: "Do you need my passwords?",
        a: "No. You add us as a manager or user on your pages and accounts. You stay the owner and can remove us at any time.",
      },
    ],
    hustleTitle: "Online Presence Analyst",
    hustleNeeds: ["Experience with Meta Business Suite", "Clear written reports"],
  }),

  // ---------- Cybersecurity ----------
  s({
    slug: "website-security-scan",
    name: "Website Security Scan",
    category: "cybersecurity",
    size: "big",
    unit: "per website",
    summary:
      "A check of your website for common weaknesses: outdated plugins, missing security headers, exposed files and weak SSL settings.",
    forWho: "Any business with a website, especially WordPress sites.",
    deliverables: [
      "Automated and manual checks",
      "Risk rating for each finding",
      "Plain-English fix list",
    ],
    turnaround: "2 working days",
    keywords: [
      "website security check Nigeria",
      "website vulnerability scan",
      "cybersecurity services Nigeria",
      "WordPress security Nigeria",
    ],
    faqs: [
      {
        q: "Will the scan break my site?",
        a: "No. We only run safe checks, and only on sites you own or have permission to test.",
      },
    ],
    hustleTitle: "Web Security Analyst",
    hustleNeeds: [
      "Knows OWASP Top 10 basics",
      "Experience with scanners such as OWASP ZAP or Nikto",
    ],
  }),
  s({
    slug: "penetration-testing",
    name: "Penetration Testing for Small Businesses",
    category: "cybersecurity",
    size: "big",
    unit: "per web app",
    businessFrom: 75_000,
    summary:
      "An ethical hacker tests your web app or portal the way an attacker would, within agreed rules, and shows you how to fix what they find.",
    forWho:
      "Fintechs, schools, clinics and SaaS businesses with customer logins or payments.",
    deliverables: [
      "Written scope and permission",
      "Manual testing of key flows",
      "Findings report with severity and proof",
      "Free re-test of fixed issues",
    ],
    turnaround: "5 to 10 working days",
    keywords: [
      "penetration testing Nigeria",
      "pen test small business",
      "ethical hacker Nigeria",
      "web app security testing Lagos",
    ],
    faqs: [
      {
        q: "Is this legal?",
        a: "Yes. Testing only starts after you sign a scope and permission letter for systems you own.",
      },
      {
        q: "Why is it priced higher?",
        a: "A pen test is several days of skilled work. The price covers the whole engagement, not one task.",
      },
    ],
    hustleTitle: "Junior Penetration Tester",
    hustleNeeds: [
      "Hands-on lab or CTF experience",
      "Burp Suite or similar",
      "Strict ethics and confidentiality",
    ],
  }),
  s({
    slug: "business-email-security",
    name: "Business Email Security Setup",
    category: "cybersecurity",
    size: "big",
    unit: "per domain",
    summary:
      "Stop scammers sending email as your business and keep your emails out of spam with SPF, DKIM and DMARC set up correctly.",
    forWho: "Any business using email on its own domain.",
    deliverables: [
      "SPF, DKIM and DMARC records",
      "Spam and spoofing test",
      "Two-step login turned on for key accounts",
    ],
    turnaround: "2 working days",
    keywords: [
      "email security Nigeria",
      "DMARC setup",
      "stop email spoofing",
      "business email setup Nigeria",
    ],
    faqs: [
      {
        q: "Do you need my domain login?",
        a: "Either add us to your DNS account or we send you the exact records to paste.",
      },
    ],
    hustleTitle: "Email Security Technician",
    hustleNeeds: ["Understands DNS records", "Has set up DMARC before"],
  }),
  s({
    slug: "social-account-security",
    name: "Social Media Account Security Lock-Down",
    category: "cybersecurity",
    size: "small",
    unit: "per account",
    summary:
      "Protect your business Instagram, Facebook or WhatsApp from takeover: two-step login, recovery details, admin clean-up and scam awareness.",
    forWho: "Businesses whose page is their shop.",
    deliverables: [
      "Two-step login on",
      "Recovery email and phone checked",
      "Old admins and apps removed",
      "One-page safety guide",
    ],
    turnaround: "1 working day",
    keywords: [
      "secure Instagram account",
      "Facebook page hacked Nigeria",
      "social media security for business",
    ],
    faqs: [
      {
        q: "Can you recover a hacked account?",
        a: "We guide you through the official recovery steps, but only the platform can restore an account.",
      },
    ],
    hustleTitle: "Account Security Assistant",
    hustleNeeds: [
      "Knows Meta and WhatsApp security settings",
      "Trustworthy and discreet",
    ],
  }),
  s({
    slug: "phishing-awareness-training",
    name: "Staff Phishing & Scam Awareness Session",
    category: "cybersecurity",
    size: "big",
    unit: "per session (up to 20 staff)",
    summary:
      "A practical one-hour session, online or on site, that teaches staff to spot fake alerts, payment scams and phishing links.",
    forWho:
      "Offices, schools, shops and any team that handles money or customer data.",
    deliverables: [
      "One-hour session",
      "Real Nigerian scam examples",
      "Quiz and checklist for staff",
    ],
    turnaround: "Booked within 5 working days",
    keywords: [
      "cybersecurity awareness training Nigeria",
      "phishing training for staff",
      "scam awareness training Lagos",
    ],
    faqs: [
      {
        q: "Can you send a test phishing email?",
        a: "Yes, as an extra task, with written approval from management first.",
      },
    ],
    hustleTitle: "Security Awareness Trainer",
    hustleNeeds: ["Cybersecurity knowledge", "Confident presenter"],
  }),
  s({
    slug: "office-wifi-security-check",
    name: "Office Wi-Fi & Network Security Check",
    category: "cybersecurity",
    size: "big",
    unit: "per office",
    summary:
      "An on-site check of your router, Wi-Fi passwords, guest network and shared devices, with simple fixes applied on the spot.",
    forWho: "Small offices, schools, clinics and shops with shared Wi-Fi.",
    deliverables: [
      "Router and Wi-Fi settings check",
      "Guest network set up",
      "Default passwords changed",
      "Short report",
    ],
    turnaround: "Visit within 5 working days",
    keywords: [
      "network security check Nigeria",
      "secure office WiFi",
      "IT support small business Nigeria",
    ],
    faqs: [
      {
        q: "Which cities?",
        a: "Anambra first, then Lagos and Abuja where we have technicians. Mention your city in the brief.",
      },
    ],
    hustleTitle: "Network Security Technician",
    hustleNeeds: [
      "Router and Wi-Fi configuration skills",
      "Lives in a covered city",
    ],
  }),
];

export const businessPrice = (svc: Service) =>
  svc.businessFrom ?? PRICE_TIERS[svc.size].businessFrom;
export const talentPay = (svc: Service) => PRICE_TIERS[svc.size].talentPay;
/** Listings show estimated earnings at Contractor level, never per-task or trial pay (Bill 6 Dec). */
export const CONTRACTOR_WEEKLY = 20_000;
export const CONTRACTOR_MONTHLY = CONTRACTOR_WEEKLY * 4;
export const PAY_LINE = "Pay per task, paid out weekly";
export const GROW_NOTE = "Grow beyond Contractor to Pro and Expert for higher pay.";

export const getService = (slug: string) =>
  SERVICES.find((x) => x.slug === slug);
/** Talent role page where applicants for a side hustle category apply (one role per category). */
export const sideHustleRolePath = (categorySlug: string) =>
  `/talent/roles/side-hustles-${categorySlug}`;

export const getServiceCategory = (slug: string) =>
  SERVICE_CATEGORIES.find((c) => c.slug === slug);
export const servicesInCategory = (slug: string) =>
  SERVICES.filter((x) => x.category === slug);

// ---------- Compact entries (added 15 Nov 2026) ----------
// [slug, name, size, unit, summary, forWho, deliverables, turnaround, keywords, hustleTitle, hustleNeeds, businessFrom?]
type Row = [
  string,
  string,
  TaskSize,
  string,
  string,
  string,
  string[],
  string,
  string[],
  string,
  string[],
  number?,
];

const ROWS: Record<string, Row[]> = {
  "content-creative": [
    [
      "ugc-video-ads",
      "UGC-Style Video Ads",
      "big",
      "per video",
      "A real person films an honest, selfie-style video showing your product, ready for TikTok, Instagram and WhatsApp ads.",
      "Online sellers, beauty, food and consumer brands.",
      [
        "One 30 to 60 second video",
        "Hook, demo and call to action",
        "Raw and edited files",
      ],
      "4 working days",
      ["UGC creators Nigeria", "UGC video ads Nigeria", "TikTok ad creator"],
      "UGC Content Creator",
      ["Comfortable on camera", "Good phone camera and light"],
    ],
    [
      "explainer-video",
      "Animated Explainer Video",
      "big",
      "per 60-second video",
      "A simple animated video that explains what your business does, for your website, pitch or social media.",
      "Startups, schools, NGOs and service businesses.",
      [
        "Script and storyboard",
        "60-second animation with voiceover",
        "Two rounds of changes",
      ],
      "5 working days",
      [
        "explainer video Nigeria",
        "animated video for business",
        "motion graphics Nigeria",
      ],
      "Explainer Video Animator",
      ["Motion graphics or animation tools", "Portfolio of animated videos"],
      30000,
    ],
    [
      "youtube-video-editing",
      "YouTube Video Editing",
      "big",
      "per video up to 15 minutes",
      "Long-form YouTube editing with cuts, b-roll, captions, music and a click-worthy thumbnail.",
      "Creators, churches, coaches and brands on YouTube.",
      [
        "Edited video up to 15 minutes",
        "Captions and chapters",
        "Thumbnail design",
      ],
      "3 working days",
      [
        "YouTube video editor Nigeria",
        "hire video editor for YouTube",
        "church video editing",
      ],
      "YouTube Video Editor",
      ["Premiere Pro, DaVinci or CapCut desktop", "Sample long-form edit"],
    ],
    [
      "youtube-thumbnail-design",
      "YouTube Thumbnail Design",
      "small",
      "per 2 thumbnails",
      "Bold thumbnails that make people click, matched to your channel style.",
      "YouTubers and podcasters.",
      ["Two thumbnails", "A/B version of one", "Source file"],
      "1 working day",
      ["YouTube thumbnail design Nigeria", "thumbnail designer"],
      "Thumbnail Designer",
      ["Photoshop or Canva", "Thumbnail samples"],
    ],
    [
      "podcast-editing",
      "Podcast Audio Editing",
      "small",
      "per episode up to 45 minutes",
      "Clean audio with noise removal, levelling, intro and outro music and filler words cut.",
      "Podcasters, churches and coaches.",
      ["Edited episode", "Intro and outro added", "MP3 ready to upload"],
      "2 working days",
      ["podcast editing Nigeria", "audio editing service"],
      "Podcast Editor",
      ["Audacity, Adobe Audition or similar", "Sample edit"],
    ],
    [
      "voiceover-recording",
      "Voice-Over Recording",
      "small",
      "per 60 seconds of script",
      "A clear Nigerian or neutral-accent voice-over for ads, videos, jingles and phone menus.",
      "Brands, agencies and app makers.",
      ["Recorded voice-over", "Two takes", "WAV and MP3"],
      "1 working day",
      [
        "voice over artist Nigeria",
        "Nigerian voice over for ads",
        "jingle voice Nigeria",
      ],
      "Voice-Over Artist",
      ["Clear voice and quiet room", "Decent microphone"],
    ],
    [
      "menu-price-list-design",
      "Menu & Price List Design",
      "small",
      "per design",
      "A clean, readable menu or price list for your restaurant, salon, pharmacy or shop, for print and WhatsApp.",
      "Restaurants, salons, bakeries and shops.",
      [
        "One menu or price list",
        "Print and phone sizes",
        "Two rounds of changes",
      ],
      "1 working day",
      [
        "menu design Nigeria",
        "price list design",
        "restaurant menu designer Lagos",
      ],
      "Menu & Print Designer",
      ["Canva or Illustrator", "Print design samples"],
    ],
    [
      "business-card-design",
      "Business Card & Letterhead Design",
      "small",
      "per design set",
      "Matching business card and letterhead in your brand colours, print-ready.",
      "New businesses and professionals.",
      ["Business card front and back", "Letterhead", "Print-ready PDF"],
      "1 working day",
      ["business card design Nigeria", "letterhead design"],
      "Stationery Designer",
      ["Print design experience", "Portfolio samples"],
    ],
    [
      "presentation-design",
      "Pitch Deck & Presentation Design",
      "big",
      "per 10 slides",
      "Turn your notes into a clear, good-looking deck for investors, clients or staff.",
      "Founders, consultants and schools.",
      [
        "Up to 10 designed slides",
        "Charts and icons",
        "Editable PowerPoint or Google Slides",
      ],
      "3 working days",
      [
        "pitch deck design Nigeria",
        "presentation designer",
        "PowerPoint design service",
      ],
      "Presentation Designer",
      ["PowerPoint, Google Slides or Canva", "Deck samples"],
    ],
    [
      "infographic-design",
      "Infographic Design",
      "small",
      "per infographic",
      "Complex information made simple in one shareable graphic.",
      "NGOs, schools, health and finance businesses.",
      ["One infographic", "Social and print sizes", "Source file"],
      "2 working days",
      ["infographic design Nigeria", "data visualisation design"],
      "Infographic Designer",
      ["Design tools", "Information design samples"],
    ],
    [
      "event-photography",
      "Event Photography",
      "big",
      "per 2-hour event",
      "A photographer covers your launch, training, graduation or business event and delivers edited photos.",
      "Businesses, schools and churches with events.",
      ["2 hours of coverage", "50+ edited photos", "Online gallery"],
      "Photos within 3 working days",
      [
        "event photographer Nigeria",
        "corporate event photography Lagos",
        "photographer in Anambra",
      ],
      "Event Photographer",
      ["Own camera", "Event portfolio"],
      25000,
    ],
    [
      "product-photography",
      "Product Photography (Studio)",
      "big",
      "per 10 products",
      "Clean studio photos of your products for your website, Jumia, Instagram and catalogues.",
      "Online sellers and manufacturers.",
      [
        "10 products, 2 angles each",
        "White background and styled shots",
        "Edited files",
      ],
      "3 working days",
      ["product photography Nigeria", "e-commerce product photographer Lagos"],
      "Product Photographer",
      ["Camera and lighting", "Product photo samples"],
    ],
    [
      "ai-avatar-videos",
      "AI Avatar Spokesperson Videos",
      "small",
      "per video",
      "A realistic AI presenter reads your script in English or Pidgin, for training, ads and announcements.",
      "Schools, businesses and trainers who need many videos fast.",
      ["One avatar video up to 2 minutes", "Captions", "Your logo and colours"],
      "1 working day",
      ["AI avatar video", "AI presenter video Nigeria", "AI spokesperson"],
      "AI Avatar Video Producer",
      ["HeyGen, Synthesia or similar", "Sample video"],
    ],
    [
      "whatsapp-status-videos",
      "WhatsApp Status Video Pack",
      "small",
      "per pack of 3",
      "Three short vertical videos made for WhatsApp Status and Stories, with text and music.",
      "Shops and service businesses that sell on WhatsApp.",
      ["3 videos up to 30 seconds", "Text overlays", "Music"],
      "1 working day",
      ["WhatsApp status video maker", "status ads for business"],
      "Status Video Creator",
      ["CapCut or similar", "Sample status videos"],
    ],
  ],
  "marketing-social-media": [
    [
      "referral-programme-setup",
      "Referral Programme Setup",
      "small",
      "per business",
      "Turn happy customers into new ones: we design a simple referral offer, the codes or links, the WhatsApp and social posts to launch it, and a sheet to track who brought whom.",
      "Shops, apps and service businesses with some customers already.",
      ["Referral offer and rules", "Codes or links", "Launch posts and tracking sheet"],
      "3 working days",
      ["referral program ideas", "customer referral program Nigeria", "word of mouth marketing"],
      "Referral Programme Builder",
      ["Marketing sense", "Comfortable with Google Sheets"],
      25000,
    ],
    [
      "facebook-instagram-ads",
      "Facebook & Instagram Ads Setup",
      "big",
      "per campaign",
      "We set up a targeted Meta ads campaign with audience, creatives and tracking, and hand you a simple report after a week.",
      "Businesses ready to spend on ads.",
      [
        "Campaign and audience setup",
        "Two ad creatives",
        "Pixel or WhatsApp tracking",
        "Week-one report",
      ],
      "2 working days",
      [
        "Facebook ads expert Nigeria",
        "Instagram ads manager",
        "Meta ads setup Lagos",
      ],
      "Meta Ads Specialist",
      ["Has run Meta ad campaigns", "Results screenshots"],
    ],
    [
      "google-ads-setup",
      "Google Ads Setup",
      "big",
      "per campaign",
      "A Google Search or Maps ads campaign for the keywords your customers type, with conversion tracking.",
      "Service businesses, schools and clinics.",
      [
        "Keyword research",
        "Campaign and ads setup",
        "Conversion tracking",
        "Week-one report",
      ],
      "3 working days",
      [
        "Google Ads expert Nigeria",
        "Google ads for small business",
        "PPC Nigeria",
      ],
      "Google Ads Specialist",
      ["Google Ads experience", "Certification a plus"],
    ],
    [
      "tiktok-account-growth",
      "TikTok Account Management (Weekly)",
      "big",
      "per week",
      "Trend-aware TikTok content posted for you each week, with captions, sounds and comment replies.",
      "Brands targeting young Nigerian customers.",
      [
        "5 TikToks for the week",
        "Trend and sound research",
        "Comment replies",
        "Weekly report",
      ],
      "Starts within 3 working days",
      ["TikTok manager Nigeria", "TikTok marketing for business"],
      "TikTok Content Manager",
      ["Active TikTok user", "Video editing basics"],
    ],
    [
      "linkedin-profile-optimisation",
      "LinkedIn Profile & Page Optimisation",
      "small",
      "per profile or page",
      "A stronger LinkedIn profile or company page that shows up in search and earns trust.",
      "Founders, professionals and B2B businesses.",
      [
        "Headline, about and experience rewrite",
        "Banner image",
        "Keyword optimisation",
      ],
      "2 working days",
      ["LinkedIn profile optimisation Nigeria", "LinkedIn page setup"],
      "LinkedIn Profile Writer",
      ["Strong writing", "LinkedIn know-how"],
    ],
    [
      "email-newsletter",
      "Email Newsletter Writing & Sending",
      "small",
      "per newsletter",
      "A newsletter written, designed and sent to your list in Mailchimp, Brevo or similar.",
      "Businesses with a customer email list.",
      [
        "Newsletter copy and design",
        "Sent or scheduled",
        "Open and click report",
      ],
      "2 working days",
      [
        "email marketing Nigeria",
        "newsletter writer",
        "Mailchimp expert Nigeria",
      ],
      "Email Marketing Assistant",
      ["Mailchimp, Brevo or similar", "Writing samples"],
    ],
    [
      "copywriting",
      "Copywriting for Ads & Websites",
      "small",
      "per piece",
      "Clear words that sell: ad copy, website sections, product descriptions or sales messages.",
      "Any business that writes to sell.",
      ["One piece of copy", "Two versions to test", "One round of edits"],
      "1 working day",
      ["copywriter Nigeria", "sales copy writer", "website copywriting Lagos"],
      "Copywriter",
      ["Persuasive writing samples", "Good grammar"],
    ],
    [
      "influencer-outreach",
      "Micro-Influencer Outreach",
      "big",
      "per 10 influencers contacted",
      "We find and contact relevant Nigerian micro-influencers for your brand and share their rates and audience.",
      "Consumer brands and new product launches.",
      [
        "10 relevant influencers",
        "Rates and audience notes",
        "Outreach messages sent",
      ],
      "4 working days",
      ["influencer marketing Nigeria", "find Instagram influencers Nigeria"],
      "Influencer Outreach Assistant",
      ["Knows Nigerian social media scene", "Organised in spreadsheets"],
    ],
    [
      "community-management",
      "Online Community Management",
      "small",
      "per week",
      "Your WhatsApp group, Telegram or Facebook group kept active and clean, with daily posts and moderation.",
      "Brands, churches, schools and creators with groups.",
      ["Daily engagement posts", "Moderation", "Weekly summary"],
      "Starts within 2 working days",
      ["community manager Nigeria", "WhatsApp group manager"],
      "Community Moderator",
      ["Patient and friendly", "Active on WhatsApp and Telegram"],
    ],
    [
      "local-seo-citations",
      "Local SEO Business Listings",
      "small",
      "per 10 listings",
      "Your business added consistently to Nigerian and global directories so customers and Google find you.",
      "Local businesses.",
      [
        "10 directory listings",
        "Consistent name, address and phone",
        "Login sheet",
      ],
      "2 working days",
      ["local SEO Nigeria", "business directory listing Nigeria"],
      "Local SEO Assistant",
      ["Careful data entry", "Basic SEO"],
    ],
    [
      "seo-on-page-fixes",
      "On-Page SEO Fixes",
      "big",
      "per 5 pages",
      "Titles, descriptions, headings, image text and internal links fixed on your key pages.",
      "Websites that rank poorly.",
      ["5 pages optimised", "Before and after notes", "Search Console check"],
      "3 working days",
      ["on-page SEO Nigeria", "SEO optimisation service"],
      "On-Page SEO Specialist",
      ["WordPress or CMS access skills", "SEO basics"],
    ],
    [
      "backlink-outreach",
      "Backlink & Guest Post Outreach",
      "big",
      "per 3 placements",
      "Honest outreach to relevant websites for guest posts and mentions that build your Google authority.",
      "Businesses investing in SEO.",
      ["Prospect list", "Outreach emails", "3 live placements"],
      "10 working days",
      ["backlinks Nigeria", "guest posting Nigeria", "link building service"],
      "Link Building Assistant",
      ["Good email writing", "SEO knowledge"],
      45000,
    ],
    [
      "sms-marketing-campaign",
      "Bulk SMS Campaign Setup",
      "small",
      "per campaign",
      "A compliant bulk SMS campaign written and scheduled to your opted-in customers.",
      "Shops, schools and churches with customer lists.",
      ["Message written", "Sender ID and list setup", "Delivery report"],
      "1 working day",
      ["bulk SMS marketing Nigeria", "SMS campaign"],
      "SMS Campaign Assistant",
      ["Experience with bulk SMS tools", "Careful with lists"],
    ],
  ],
  "field-sales": [
    [
      "first-customers-sprint",
      "First 10 Customers Sprint",
      "big",
      "per sprint",
      "For founders who have built something and need paying customers. We find 50 likely buyers, reach them by phone and WhatsApp with your offer, follow up, and hand you the ones who said yes or want to talk.",
      "Solo founders and new small businesses.",
      ["50 likely buyers found and contacted", "Follow-ups and replies logged", "List of interested people to close"],
      "7 to 10 working days",
      ["how to get first customers", "get first paying customers Nigeria", "customer acquisition for startups"],
      "Startup Sales Rep",
      ["Confident on phone and WhatsApp", "Honest, no pushy selling"],
      50000,
    ],
    [
      "product-sampling",
      "Product Sampling & Demos",
      "big",
      "per 4-hour shift",
      "Brand reps hand out samples and demo your product at markets, supermarkets, campuses and events.",
      "FMCG, food, drinks and beauty brands.",
      [
        "One rep for 4 hours",
        "Samples handed out and counted",
        "Photos and customer feedback",
      ],
      "Booked within 5 working days",
      [
        "product sampling Nigeria",
        "brand activation Lagos",
        "promo girls and boys Nigeria",
      ],
      "Brand Activation Rep",
      ["Friendly and energetic", "Lives in the target city"],
    ],
    [
      "retail-shelf-audit",
      "Retail Shelf Audit",
      "small",
      "per 5 stores",
      "Reps check your product on shop shelves: price, stock, placement and competitor activity, with photos.",
      "Product brands and distributors.",
      ["5 store visits", "Checklist and photos", "Summary sheet"],
      "3 working days",
      ["retail audit Nigeria", "merchandising check", "shelf audit Lagos"],
      "Retail Auditor",
      ["Lives near target stores", "Smartphone for photos"],
    ],
    [
      "merchandising",
      "Merchandising Visits",
      "small",
      "per 5 stores",
      "Reps arrange your products, posters and display materials in shops for better visibility.",
      "FMCG brands and distributors.",
      [
        "5 store visits",
        "Products arranged and posters placed",
        "Before and after photos",
      ],
      "3 working days",
      ["merchandiser Nigeria", "retail merchandising service"],
      "Merchandiser",
      ["Neat and reliable", "Lives near target stores"],
    ],
    [
      "school-outreach",
      "School & Campus Outreach",
      "big",
      "per 5 schools visited",
      "Reps visit schools or campuses to present your programme, product or event to the right contact.",
      "EdTech, training, publishers and youth brands.",
      [
        "5 schools visited",
        "Contact person and feedback logged",
        "Materials left",
      ],
      "5 working days",
      ["school marketing Nigeria", "campus ambassador program Nigeria"],
      "School Outreach Rep",
      ["Confident with school staff", "Lives in the target city"],
    ],
    [
      "event-registration-promotion",
      "Event Promotion & Sign-Ups",
      "small",
      "per 20 confirmed sign-ups",
      "Reps and online promoters get real people registered for your event, training or launch.",
      "Event organisers, churches and trainers.",
      ["20 confirmed sign-ups", "Contacts in a sheet", "Reminder messages"],
      "Before your event date",
      ["event promotion Nigeria", "get people to register for event"],
      "Event Promoter",
      ["Wide network", "Persuasive"],
    ],
    [
      "sales-calls-telemarketing",
      "Telemarketing & Sales Calls",
      "small",
      "per 30 calls",
      "Polite, scripted calls to your leads to qualify interest, book visits or follow up quotes.",
      "B2B sellers, schools and service businesses.",
      ["30 calls made", "Outcome logged per call", "Hot leads flagged"],
      "2 working days",
      [
        "telemarketing Nigeria",
        "outbound sales calls service",
        "call centre outsourcing Nigeria",
      ],
      "Telemarketer",
      ["Clear phone voice", "Airtime-ready phone"],
    ],
    [
      "delivery-verification",
      "Address & Business Verification Visits",
      "small",
      "per 5 addresses",
      "A rep visits addresses to confirm a business or customer exists, with photos and GPS location.",
      "Lenders, logistics and marketplaces.",
      ["5 addresses visited", "Photo and GPS proof", "Short notes"],
      "3 working days",
      ["address verification Nigeria", "business verification visit"],
      "Field Verification Agent",
      ["Lives in the target area", "Smartphone with GPS"],
    ],
  ],
  "web-development": [
    [
      "payment-setup",
      "Online Payment Setup (Paystack / Flutterwave)",
      "small",
      "per business",
      "Start taking card, transfer and USSD payments online: we set up your Paystack or Flutterwave account details, payment links or a checkout on your website, and test a real payment.",
      "Small businesses and solo sellers.",
      ["Payment links or website checkout", "Test payment", "Short how-to for your team"],
      "2 working days",
      ["how to receive payment online Nigeria", "Paystack setup", "Flutterwave payment link"],
      "Payment Setup Assistant",
      ["Has set up Paystack or Flutterwave", "Careful with business details"],
      15000,
    ],
    [
      "app-store-optimisation",
      "App Store Optimisation (ASO)",
      "small",
      "per store",
      "Get your app found: we rewrite your Play Store or App Store title, short and full description and screenshot text around the words your users search for.",
      "App founders with a live or soon-to-launch app.",
      ["Keyword list", "New title and descriptions", "Screenshot captions"],
      "3 working days",
      ["app store optimisation", "ASO for Play Store", "get more app downloads"],
      "ASO Writer",
      ["Understands app stores", "Clear, persuasive writing"],
      25000,
    ],
    [
      "app-launch-kit",
      "App or Product Launch Kit",
      "big",
      "per launch",
      "Everything to launch well: a waitlist or launch page, launch posts for WhatsApp, LinkedIn and X, and a Product Hunt listing prepared for launch day.",
      "Founders launching an app, SaaS or digital product.",
      ["Waitlist or launch page", "Launch posts pack", "Product Hunt listing draft"],
      "5 working days",
      ["product launch checklist", "Product Hunt launch help", "app launch marketing"],
      "Launch Marketer",
      ["Has launched a product or app", "Good writer"],
      30000,
    ],
    [
      "business-website-build",
      "Small Business Website (5 Pages)",
      "big",
      "per website",
      "A fast, mobile-first website for your business with WhatsApp, Google Maps and contact forms, built with modern AI tools.",
      "Businesses without a website or with an outdated one.",
      [
        "Up to 5 pages",
        "WhatsApp, map and contact form",
        "Basic SEO and analytics",
        "Training video",
      ],
      "7 working days",
      [
        "website design Nigeria",
        "affordable website for small business",
        "web designer Lagos",
      ],
      "Website Builder",
      ["Has built websites with code, WordPress or AI tools", "Live portfolio"],
      120000,
    ],
    [
      "ecommerce-store-setup",
      "Online Store Setup",
      "big",
      "per store",
      "An online store with products, payments (Paystack or Flutterwave) and delivery options, ready to sell.",
      "Shops and brands moving online.",
      [
        "Store with up to 30 products",
        "Payment gateway connected",
        "Delivery and order emails",
      ],
      "7 working days",
      [
        "ecommerce website Nigeria",
        "online store setup Paystack",
        "Shopify Nigeria",
      ],
      "E-commerce Store Builder",
      ["Shopify, WooCommerce or similar", "Store portfolio"],
      150000,
    ],
    [
      "website-speed-optimisation",
      "Website Speed Optimisation",
      "big",
      "per website",
      "Your slow website made faster on Nigerian mobile networks: image compression, caching and clean-up.",
      "Sites that take long to load.",
      [
        "Speed test before and after",
        "Images and scripts optimised",
        "Caching set up",
      ],
      "3 working days",
      ["website speed optimisation", "make website faster Nigeria"],
      "Web Performance Developer",
      ["Knows PageSpeed and caching", "Before-and-after examples"],
    ],
    [
      "domain-email-setup",
      "Domain & Business Email Setup",
      "small",
      "per domain",
      "Your own domain connected to professional email (Google Workspace, Zoho or similar) on phones and laptops.",
      "Businesses still using Gmail or Yahoo addresses.",
      [
        "Domain connected",
        "Up to 3 mailboxes set up",
        "Phone and laptop setup guide",
      ],
      "1 working day",
      [
        "business email setup Nigeria",
        "Google Workspace Nigeria",
        "custom domain email",
      ],
      "Email Setup Technician",
      ["DNS and email setup experience", "Patient with clients"],
    ],
    [
      "website-migration",
      "Website Migration & Hosting Move",
      "big",
      "per website",
      "Move your website to better hosting or a new domain without losing pages, emails or Google ranking.",
      "Businesses unhappy with their host.",
      ["Full backup", "Site and email moved", "Redirects and checks"],
      "3 working days",
      ["website migration Nigeria", "change web hosting"],
      "Website Migration Specialist",
      ["Hosting and DNS skills", "Careful with backups"],
    ],
    [
      "api-integration",
      "Payment & API Integration",
      "big",
      "per integration",
      "Connect your site or app to Paystack, Flutterwave, WhatsApp, SMS or another API.",
      "Businesses and startups with a website or app.",
      ["Integration built and tested", "Error handling", "Hand-over notes"],
      "3 to 5 working days",
      [
        "Paystack integration developer",
        "API integration Nigeria",
        "Flutterwave integration",
      ],
      "Integration Developer",
      ["Backend or full-stack experience", "Has integrated payment APIs"],
      30000,
    ],
    [
      "mobile-app-bug-fix",
      "Mobile App Bug Fix",
      "big",
      "per bug",
      "One bug in your Flutter, React Native or native app found and fixed, tested on real phones.",
      "App owners without a full-time developer.",
      ["Bug fixed", "Tested on Android and iPhone", "Change notes"],
      "2 to 4 working days",
      [
        "mobile app developer Nigeria",
        "fix my app",
        "Flutter developer Nigeria",
      ],
      "Mobile App Fixer",
      ["Flutter or React Native experience", "Published app"],
    ],
    [
      "app-store-publishing",
      "App Store & Play Store Publishing",
      "big",
      "per store",
      "We prepare your listing, screenshots and builds, and handle submission to Google Play and the App Store.",
      "Founders with a finished app.",
      [
        "Store listings and screenshots",
        "Build upload and submission",
        "Review issue handling",
      ],
      "5 working days",
      ["publish app on Play Store Nigeria", "App Store submission help"],
      "App Publishing Assistant",
      ["Has published apps", "Knows store policies"],
      // Bill, 1 Dec 2026: from N50,000, and no discount code takes it below that.
      50000,
    ],
    [
      "app-code-review",
      "Code Review Before Store Publishing",
      "big",
      "per app",
      "A senior developer reviews your app's code before submission: crashes, store-policy problems, security issues and anything that would get it rejected.",
      "Founders about to publish an app.",
      ["Code and build review", "List of fixes before submission", "Store-policy check"],
      "3 working days",
      ["app code review Nigeria", "review my app before Play Store"],
      "App Code Reviewer",
      ["Has published apps", "Can read Flutter, React Native or native code"],
      25000,
    ],
    [
      "mvp-prototype",
      "Clickable App Prototype",
      "big",
      "per prototype",
      "A clickable Figma prototype of your app idea, ready to show investors or test with users.",
      "Founders and product teams.",
      ["Up to 8 screens", "Clickable prototype", "Design file"],
      "5 working days",
      ["app prototype Nigeria", "UI UX designer Nigeria", "Figma designer"],
      "UI/UX Designer",
      ["Figma skills", "Product design portfolio"],
      40000,
    ],
    [
      "google-sheets-crm",
      "Simple CRM in Google Sheets",
      "big",
      "per CRM",
      "A ready-to-use customer tracker with follow-up reminders, built in Google Sheets for your team.",
      "Small sales teams and service businesses.",
      ["Customer and deal tabs", "Follow-up reminders", "How-to video"],
      "3 working days",
      ["simple CRM for small business", "Google Sheets CRM"],
      "Spreadsheet Systems Builder",
      ["Advanced Google Sheets", "Apps Script a plus"],
    ],
    [
      "data-analysis-report",
      "Data Analysis Report",
      "big",
      "per report",
      "Your sales, survey or operations data analysed with clear charts and three things to act on.",
      "Owners and managers with data but no analyst.",
      ["Cleaned data", "Charts and dashboard", "Findings summary"],
      "4 working days",
      ["data analyst Nigeria", "data analysis service", "business data report"],
      "Data Analyst",
      ["Excel, Sheets, SQL or Python", "Sample analysis"],
    ],
  ],
  "testing-qa": [
    [
      "play-store-closed-testing",
      "Play Store Closed Testing (12 Testers, 14 Days)",
      "small",
      "per app",
      "Google now asks new developer accounts for 12 testers on a closed test for 14 days before an app can go public. We supply 12 real Android testers who stay opted in and use your app daily, with feedback you can act on.",
      "Solo developers and founders with a new Google Play account.",
      ["12 real testers opted in for 14 days", "Daily use and written feedback", "Production-access checklist"],
      "14 days from your testing link",
      ["12 testers for 14 days", "Google Play closed testing testers", "Play Store testers Nigeria"],
      "App Tester (Closed Testing)",
      ["Android phone", "Can use the app daily for 14 days"],
      60000,
    ],
    [
      "payment-flow-testing",
      "Payment Flow Testing",
      "small",
      "per test session",
      "Testers try your checkout with cards, transfers and USSD on real Nigerian banks and networks.",
      "E-commerce sites and fintech apps.",
      [
        "Payment paths tested",
        "Failures with screenshots",
        "Bank and network notes",
      ],
      "1 working day",
      ["payment testing Nigeria", "checkout testing", "fintech QA testing"],
      "Payment Flow Tester",
      ["Smartphone with banking apps", "Careful and honest"],
    ],
    [
      "accessibility-check",
      "Website Accessibility Check",
      "small",
      "per website",
      "Check that people with poor sight, older users and screen reader users can use your website, with fixes listed.",
      "Schools, government suppliers and serious brands.",
      ["Key pages checked", "Issues with severity", "Fix list"],
      "3 working days",
      ["website accessibility audit", "WCAG check Nigeria"],
      "Accessibility Tester",
      ["Knows WCAG basics", "Screen reader experience"],
      15000,
    ],
    [
      "device-compatibility-testing",
      "Device Compatibility Testing",
      "small",
      "per 5 devices",
      "Your app or site tested on 5 popular phones and browsers in Nigeria (Tecno, Infinix, Samsung, iPhone).",
      "App and website owners.",
      ["5 device test reports", "Screenshots of issues", "Summary table"],
      "2 working days",
      ["Tecno Infinix app testing", "device testing Nigeria"],
      "Device Tester",
      ["Access to several phones", "Detail-minded"],
      15000,
    ],
    [
      "beta-tester-group",
      "Beta Tester Group",
      "small",
      "per 10 testers for 1 week",
      "Ten real users try your new app or feature for a week and send structured feedback.",
      "Startups before launch.",
      ["10 recruited testers", "Daily feedback form", "Summary report"],
      "Starts within 5 working days",
      ["beta testers Nigeria", "find app testers", "user testing group"],
      "Beta Tester",
      ["Uses apps daily", "Gives honest feedback"],
      50000,
    ],
    [
      "form-survey-testing",
      "Form & Survey Testing",
      "small",
      "per form",
      "Your sign-up, application or survey form filled out by testers to catch confusing questions and errors.",
      "Schools, NGOs and businesses with online forms.",
      [
        "Form tested on phone and laptop",
        "Confusing fields flagged",
        "Suggested fixes",
      ],
      "1 working day",
      ["form testing", "survey testing service"],
      "Form Tester",
      ["Smartphone", "Clear notes"],
    ],
    [
      "game-testing",
      "Game Testing",
      "small",
      "per test session",
      "Testers play your mobile or web game and report bugs, balance problems and boring moments.",
      "Game studios and indie developers.",
      ["One 60-minute play session", "Bug list", "Fun and difficulty notes"],
      "1 working day",
      ["game tester Nigeria", "mobile game testing"],
      "Game Tester",
      ["Plays mobile games", "Writes clear bug reports"],
    ],
  ],
  cybersecurity: [
    [
      "password-manager-rollout",
      "Password Manager & 2FA Rollout",
      "big",
      "per team up to 10",
      "Move your team off shared passwords to a password manager with two-step login on key accounts.",
      "Small teams sharing logins on WhatsApp.",
      ["Password manager set up", "Staff onboarded", "2FA on key accounts"],
      "3 working days",
      [
        "password manager for business",
        "two factor authentication setup Nigeria",
      ],
      "Security Setup Technician",
      ["Bitwarden, 1Password or similar", "Patient trainer"],
    ],
    [
      "data-backup-setup",
      "Data Backup Setup",
      "big",
      "per business",
      "Automatic backups for your files, website and key records so a hack or broken laptop does not ruin you.",
      "Any business with important files.",
      ["Backup plan", "Cloud backup configured", "Restore test"],
      "2 working days",
      ["data backup Nigeria", "cloud backup for small business"],
      "Backup Technician",
      ["Cloud storage and backup tools", "Careful and reliable"],
    ],
    [
      "ndpr-privacy-review",
      "Data Privacy (NDPA) Readiness Review",
      "big",
      "per business",
      "A plain-English check of how you collect and store customer data against Nigeria's Data Protection Act, with a privacy notice draft.",
      "Schools, clinics, fintechs and online businesses.",
      ["Data flow checklist", "Gaps and fixes", "Privacy notice draft"],
      "5 working days",
      ["NDPA compliance Nigeria", "NDPR audit", "data protection Nigeria"],
      "Data Privacy Analyst",
      ["Knows NDPA/NDPR basics", "Clear report writing"],
      40000,
    ],
    [
      "laptop-security-hardening",
      "Laptop & Phone Security Hardening",
      "small",
      "per device",
      "Antivirus, updates, screen locks, encryption and safe browser settings set up on a work laptop or phone.",
      "Owners and staff using personal devices for work.",
      ["Device updated and secured", "Encryption on", "Short safety checklist"],
      "1 working day",
      ["laptop security setup", "secure my phone Nigeria"],
      "Device Security Technician",
      ["Windows, Mac and Android security know-how", "Trustworthy"],
    ],
    [
      "incident-response-help",
      "Hacked Account or Website Help",
      "big",
      "per incident",
      "Fast help when something is hacked: contain it, clean it, recover access and stop it happening again.",
      "Any business that has just been hacked.",
      [
        "Triage within one working day",
        "Clean-up and recovery steps",
        "Incident report",
      ],
      "Starts within 1 working day",
      [
        "website hacked Nigeria",
        "hacked account help",
        "incident response Nigeria",
      ],
      "Incident Response Assistant",
      ["Hands-on security skills", "Calm under pressure"],
      30000,
    ],
    [
      "vulnerability-scan-network",
      "Internal Network Vulnerability Scan",
      "big",
      "per office network",
      "A scan of your office computers, servers and devices for known weaknesses, with a fix list.",
      "Offices with shared servers or many computers.",
      ["Network scan with permission", "Findings by risk", "Fix list"],
      "3 working days",
      ["network vulnerability scan Nigeria", "IT security audit"],
      "Network Security Analyst",
      ["Nmap, OpenVAS or Nessus", "Signed permission discipline"],
      40000,
    ],
  ],
  "ai-automation": [
    [
      "ai-customer-service-chatbot",
      "AI Customer Service Chatbot (Website)",
      "big",
      "per chatbot",
      "An AI chat assistant on your website that answers questions from your own prices, policies and FAQs.",
      "Businesses that answer the same questions every day.",
      [
        "Chatbot trained on your info",
        "Added to your website",
        "Hand-off to a person",
      ],
      "4 working days",
      [
        "AI chatbot for website Nigeria",
        "customer service chatbot",
        "AI assistant for business",
      ],
      "AI Chatbot Builder",
      ["No-code AI chatbot tools", "Sample bot"],
      40000,
    ],
    [
      "whatsapp-ai-agent",
      "WhatsApp AI Business Agent",
      "big",
      "per business",
      "A WhatsApp assistant that replies customers, shares prices, books and takes orders 24/7, set up and managed for you through Aboutbot.",
      "Shops, salons, hotels, schools and clinics on WhatsApp.",
      [
        "Agent trained on your business",
        "Demo before going live",
        "Monthly updates",
      ],
      "3 working days",
      [
        "WhatsApp AI agent Nigeria",
        "WhatsApp chatbot for business",
        "Aboutbot",
      ],
      "WhatsApp Agent Trainer",
      ["Knows WhatsApp Business", "Good at writing replies"],
    ],
    [
      "ai-product-descriptions",
      "AI Product Descriptions",
      "small",
      "per 20 products",
      "Product titles and descriptions written with AI and checked by a person, ready for your store or marketplace.",
      "Online sellers with many products.",
      [
        "20 titles and descriptions",
        "Keyword friendly",
        "Sheet ready to upload",
      ],
      "1 working day",
      ["product description writing", "AI product descriptions Nigeria"],
      "AI Content Assistant",
      ["Good English", "ChatGPT or Claude skills"],
    ],
    [
      "workflow-automation",
      "Workflow Automation (Zapier/Make)",
      "big",
      "per workflow",
      "Connect your forms, sheets, email and WhatsApp so repetitive steps happen automatically.",
      "Teams copying data between apps by hand.",
      ["One automated workflow", "Tested with real data", "How-to notes"],
      "3 working days",
      ["Zapier expert Nigeria", "business automation", "Make.com automation"],
      "Automation Builder",
      ["Zapier, Make or n8n experience", "Logical thinker"],
    ],
    [
      "ai-document-processing",
      "AI Invoice & Document Processing",
      "big",
      "per setup",
      "Receipts, invoices or forms read by AI and typed into a sheet or accounting tool automatically.",
      "Businesses drowning in paper and PDFs.",
      ["Extraction set up", "Output to your sheet", "Accuracy check"],
      "4 working days",
      ["AI document processing", "invoice automation Nigeria", "OCR service"],
      "Document Automation Builder",
      ["AI and OCR tools", "Spreadsheet skills"],
      30000,
    ],
    [
      "ai-training-for-staff",
      "AI Tools Training for Your Team",
      "big",
      "per session (up to 15 staff)",
      "A hands-on session that shows your staff how to use ChatGPT, Claude and other AI tools safely in daily work.",
      "Teams new to AI.",
      ["90-minute session", "Prompts for your business", "Safety guide"],
      "Booked within 5 working days",
      ["AI training for staff Nigeria", "ChatGPT training for business"],
      "AI Tools Trainer",
      ["Uses AI tools daily", "Good presenter"],
      30000,
    ],
    [
      "ai-content-calendar",
      "AI-Powered Content Calendar",
      "small",
      "per month plan",
      "A month of post ideas, captions and hashtags for your business, generated with AI and edited by a person.",
      "Owners who don't know what to post.",
      ["30 post ideas with captions", "Hashtag sets", "Posting schedule"],
      "1 working day",
      ["content calendar for business", "social media content plan Nigeria"],
      "Content Planner",
      ["Social media know-how", "AI writing tools"],
    ],
    [
      "ai-voice-assistant",
      "AI Phone Answering Setup",
      "big",
      "per business",
      "An AI voice assistant that answers calls, shares opening hours and prices, and takes messages.",
      "Clinics, hotels and service businesses that miss calls.",
      [
        "Voice assistant configured",
        "Your info and greeting",
        "Call summary emails",
      ],
      "5 working days",
      ["AI phone answering", "AI receptionist Nigeria"],
      "Voice AI Builder",
      ["Voice AI tools experience", "Testing patience"],
      50000,
    ],
  ],
  "admin-support": [
    [
      "business-plan-writing",
      "Business Plan Writing",
      "big",
      "per plan",
      "A clear business plan for your bank, grant, investor or your own direction: market, customers, money plan and next 12 months, written from a short interview with you.",
      "Small businesses and founders applying for loans, grants or investment.",
      ["Full business plan (Word/PDF)", "12-month money plan", "One round of changes"],
      "7 working days",
      ["business plan writer Nigeria", "business plan for grant", "business plan template Nigeria"],
      "Business Plan Writer",
      ["Strong writing", "Understands small business numbers"],
      50000,
    ],
    [
      "virtual-assistant-hourly",
      "Virtual Assistant (3-Hour Block)",
      "small",
      "per 3-hour block",
      "A virtual assistant handles your emails, scheduling, research, data entry or follow-ups for three focused hours.",
      "Busy owners and managers.",
      ["3 hours of assigned tasks", "End-of-block report", "Shared task list"],
      "Same or next working day",
      [
        "virtual assistant Nigeria",
        "hire virtual assistant",
        "remote assistant Lagos",
      ],
      "Virtual Assistant",
      ["Organised and reliable", "Google Workspace skills"],
    ],
    [
      "customer-support-replies",
      "Customer Support Replies",
      "small",
      "per day of coverage",
      "Your customer messages on WhatsApp, Instagram or email answered politely during business hours.",
      "Businesses with more messages than time.",
      [
        "Messages answered 9am to 5pm",
        "Hard cases flagged to you",
        "Daily summary",
      ],
      "Starts within 2 working days",
      [
        "customer support outsourcing Nigeria",
        "customer service agent for hire",
      ],
      "Customer Support Agent",
      ["Polite and quick typist", "Good English and Pidgin"],
    ],
    [
      "transcription",
      "Transcription",
      "small",
      "per 30 minutes of audio",
      "Interviews, meetings, sermons or lectures typed accurately, with speaker names and timestamps.",
      "Researchers, churches, journalists and trainers.",
      ["Typed transcript", "Speaker labels", "Timestamps"],
      "2 working days",
      ["transcription services Nigeria", "audio to text service"],
      "Transcriber",
      ["Fast accurate typing", "Good listening"],
    ],
    [
      "bookkeeping-entries",
      "Bookkeeping Entries",
      "small",
      "per 50 transactions",
      "Your receipts, sales and expenses recorded in a sheet or accounting app, ready for your accountant.",
      "Small businesses without a bookkeeper.",
      ["50 transactions recorded", "Categories applied", "Monthly summary"],
      "2 working days",
      ["bookkeeping services Nigeria", "bookkeeper for small business"],
      "Bookkeeping Assistant",
      ["Bookkeeping basics", "Excel or accounting app"],
    ],
    [
      "cv-screening",
      "CV Screening & Shortlisting",
      "small",
      "per 20 CVs",
      "We read applicants' CVs against your role and send a ranked shortlist with notes.",
      "Businesses hiring without an HR team.",
      ["20 CVs reviewed", "Ranked shortlist", "Notes per candidate"],
      "1 working day",
      ["CV screening service", "recruitment support Nigeria"],
      "Recruitment Assistant",
      ["HR or recruiting basics", "Careful reader"],
    ],
    [
      "online-research",
      "Online Research",
      "small",
      "per research task",
      "Answers you can trust: suppliers, competitors, prices, regulations or contacts, in a neat summary.",
      "Owners making decisions.",
      ["Research summary", "Sources listed", "Sheet where useful"],
      "1 working day",
      ["research assistant Nigeria", "market research online"],
      "Research Assistant",
      ["Good at Google and AI research", "Clear writer"],
    ],
    [
      "document-typing-formatting",
      "Document Typing & Formatting",
      "small",
      "per 10 pages",
      "Handwritten or scanned documents typed and formatted neatly in Word or Google Docs.",
      "Schools, churches, lawyers and offices.",
      ["10 pages typed", "Clean formatting", "Word and PDF"],
      "1 working day",
      ["typing services Nigeria", "document formatting"],
      "Typist",
      ["Fast accurate typing", "Word formatting"],
    ],
    [
      "cv-linkedin-writing",
      "CV & Cover Letter Writing",
      "small",
      "per CV",
      "A modern, ATS-friendly CV and cover letter written from your details.",
      "Job seekers and graduates.",
      ["Rewritten CV", "Tailored cover letter", "One round of edits"],
      "2 working days",
      ["CV writing service Nigeria", "professional CV writer Lagos"],
      "CV Writer",
      ["Strong writing", "Knows ATS formats"],
    ],
    [
      "proposal-grant-writing",
      "Proposal & Grant Writing",
      "big",
      "per proposal",
      "A clear, persuasive business proposal or grant application written from your notes.",
      "Businesses bidding for contracts, NGOs and founders.",
      ["Full proposal draft", "Budget section layout", "Two rounds of edits"],
      "5 working days",
      [
        "proposal writing Nigeria",
        "grant writer Nigeria",
        "business proposal writer",
      ],
      "Proposal Writer",
      ["Proposal or grant samples", "Excellent English"],
      30000,
    ],
    [
      "translation",
      "Translation (Igbo, Yoruba, Hausa, Pidgin)",
      "small",
      "per 500 words",
      "Your content translated into a Nigerian language or Pidgin by a native speaker, checked for meaning.",
      "Brands, NGOs and health campaigns.",
      ["500 words translated", "Native speaker check", "Word file"],
      "2 working days",
      [
        "Igbo translation",
        "Yoruba translator",
        "Hausa translation Nigeria",
        "Pidgin translation",
      ],
      "Translator",
      ["Native speaker", "Good written English"],
    ],
  ],
};

for (const [category, rows] of Object.entries(ROWS)) {
  for (const [
    slug,
    name,
    size,
    unit,
    summary,
    forWho,
    deliverables,
    turnaround,
    keywords,
    hustleTitle,
    hustleNeeds,
    businessFrom,
  ] of rows) {
    SERVICES.push({
      slug,
      name,
      category,
      size,
      unit,
      summary,
      forWho,
      deliverables,
      turnaround,
      keywords,
      faqs: [],
      hustleTitle,
      hustleNeeds,
      ...(businessFrom ? { businessFrom } : {}),
    });
  }
}
