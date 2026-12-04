import type { BlogPost } from "@/types/blog";

/**
 * Side hustle guides (Bill, 1 Dec 2026): one post per popular side hustle, for Nigerian
 * talents. Pay wording is fixed by the founder: free entry task first, Trial level earns
 * up to ₦5,000 a week in the first month, then the ladder on /talent/leaderboard.
 * Never promise fixed income, never say "guaranteed" or "salary", never "taskers".
 */
type Guide = {
  slug: string;
  service: string;
  role: string;
  seoTitle?: string;
  description: string;
  tags: string[];
  short: string;
  work: string;
  skills: string;
  week: string;
  example: string;
  faqs: [string, string][];
};

const howToGetTasks = (g: Guide) => `## How to get paid tasks with us

1. **Sign up as a talent** on **[/talent](/talent)** and choose ${g.role.toLowerCase()} work.
2. **Join Tech Faculty Work** at [work.techfaculty.ng](https://work.techfaculty.ng). That is where tasks are sent and where you submit your work.
3. **Do the free entry task.** Everyone starts with one, sent on Tech Faculty Work the same day you join. There is no rush; take the time to do it well, because it shows us your standard.
4. **Get paid tasks.** Once your entry task is accepted, paid tasks follow. New talents start at the **Trial** level and can earn **up to ₦5,000 a week in their first month**.
5. **Move up the ladder.** Good, on-time work moves you up to Contract talent and beyond, as shown on the **[talent leaderboard](/talent/leaderboard)**.

How much you earn depends on the tasks available and the work you get accepted, so treat it as flexible extra income, not a fixed amount.`;

const tips = `## Tips to move up faster

- Read every brief twice and ask questions on Tech Faculty Work before you start.
- Submit on time, even if a task is small.
- Fix feedback quickly and politely.
- Keep a simple portfolio of your accepted work (where the client allows it).`;

const make = (g: Guide): BlogPost => {
  const title = `How to Earn as ${/^[AEIOU]/.test(g.role) ? "an" : "a"} ${g.role} in Nigeria (2026)`;
  const faqs = [
    ...g.faqs,
    ["Is the income fixed?", "No. Pay depends on the tasks available and the work you get accepted. New talents at the Trial level can earn up to ₦5,000 a week in their first month."] as [string, string],
  ];
  return {
    slug: g.slug,
    title,
    seoTitle: g.seoTitle ?? `Earn as ${/^[AEIOU]/.test(g.role) ? "an" : "a"} ${g.role} in Nigeria | Tech Faculty NG`,
    description: g.description,
    content: `# ${title}

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** ${g.short}

## What the work is

${g.work}

## Skills and free tools

${g.skills}

## A realistic first week

${g.week}

## An example

${g.example}

${howToGetTasks(g)}

${tips}

## Frequently asked questions

${faqs.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}

## Next step

Read the **[${g.role} side hustle page](/side-hustles/${g.service})**, browse all **[side hustles](/side-hustles)**, then **[sign up as a talent](/talent)**.`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Tech Careers", ...g.tags],
    readTime: 5,
  };
};

const guides: Guide[] = [
  {
    slug: "earn-as-ai-video-creator-nigeria",
    service: "ai-video-creation",
    role: "AI Video Creator",
    description: "How to earn as an AI video creator in Nigeria: what the work is, free AI tools to start with, a first week and how to get paid tasks as a talent.",
    tags: ["make money online Nigeria", "AI video creator jobs Nigeria", "AI side hustle Nigeria", "AI video editing"],
    short: "AI video creators turn scripts, photos and ideas into short videos for businesses using AI tools for visuals, voice and captions. You need a phone or laptop, good taste and patience to fix what the AI gets wrong. With us you start with a free entry task, then move to paid tasks.",
    work: "Businesses want short promo videos, product explainers and social clips, but many cannot afford a film crew. An AI video creator writes or adapts a short script, generates or selects visuals, adds an AI or recorded voice-over, captions and music, and exports the video in the right size for Instagram, TikTok or WhatsApp status. The skill is not pressing a button; it is choosing what looks real, on-brand and clear, and removing the odd hands, wrong text and robotic voices AI tools often produce.",
    skills: "- **A clear eye** for what looks natural and what looks fake.\n- **Simple scripting:** hook, message, call to action in under 30 seconds.\n- **Free tools:** CapCut for editing and captions, Canva for frames and text, and the free tiers of AI image and video tools.\n- **Basic music and licence sense:** use tracks you are allowed to use.\n- **A steady internet connection** and enough storage for exports.",
    week: "- **Day 1:** sign up, sign in to Tech Faculty Work and read your entry task.\n- **Days 2–3:** practise: make two 15-second clips for an imaginary business, such as a Lagos bakery.\n- **Day 4:** do the entry task carefully, checking every frame.\n- **Day 5:** submit on Tech Faculty Work and note any feedback.\n- **Weekend:** fix your practice clips using the feedback and save them as samples.",
    example: "A talent in Owerri gets a brief for a 20-second clip announcing a pharmacy's new opening hours. She writes a four-line script, generates a clean shop-front style visual, adds a calm voice-over and large captions, and checks that the hours on screen match the brief exactly before submitting.",
    faqs: [["Do I need a powerful laptop?", "No. Many AI tools run in the browser, and CapCut works well on phones."], ["Do I need to show my face?", "No. AI video work is usually faceless."]],
  },
  {
    slug: "earn-as-short-form-video-editor-nigeria",
    service: "short-form-video-editing",
    role: "Short-Form Video Editor",
    seoTitle: "Earn as a Short-Form Video Editor Nigeria | Tech Faculty NG",
    description: "How to earn editing Reels, TikToks and Shorts in Nigeria: the work, free editing apps, a first week and how to get paid editing tasks as a talent.",
    tags: ["make money online Nigeria", "video editor jobs Nigeria", "Reels editing side hustle", "TikTok video editing"],
    short: "short-form video editors cut raw clips into tight Reels, TikToks and YouTube Shorts with captions, music and a strong first second. A phone with CapCut is enough to start. With us you begin with a free entry task, then get paid editing tasks.",
    work: "Businesses and creators record lots of footage but rarely have time to edit it. You receive raw clips and a brief, then trim the boring parts, put the best moment first, add captions people can read without sound, add music and transitions where they help, and export in vertical 9:16. Good editors make a 40-second clip feel like 15 seconds because every cut has a reason.",
    skills: "- **Pacing:** cutting pauses, umms and repeated takes.\n- **Captions:** accurate, readable, not covering faces or products.\n- **Free tools:** CapCut (phone or desktop), DaVinci Resolve (free desktop), Canva for cover images.\n- **Sound sense:** clean levels, music that does not drown speech.\n- **Following brand rules:** colours, fonts and logo placement.",
    week: "- **Day 1:** join, read the entry task and any style notes.\n- **Day 2:** re-edit three of your own phone clips to practise hooks and captions.\n- **Day 3:** study Reels from Nigerian brands you like and note how fast they cut.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit on Tech Faculty Work, then rest your eyes and wait for feedback.",
    example: "A talent in Ilorin receives four minutes of a caterer talking about her small chops packages. He picks the strongest 25 seconds, opens on a close-up of the food, adds captions with the package names and ends on the WhatsApp number from the brief.",
    faqs: [["Can I edit on my phone?", "Yes. CapCut on a phone is enough for most short-form tasks."], ["Do I need to film?", "Usually not. You edit footage you are sent."]],
  },
  {
    slug: "earn-as-flyer-graphic-designer-nigeria",
    service: "flyer-graphic-design",
    role: "Flyer Designer",
    description: "How to earn as a flyer and social graphic designer in Nigeria: the work, free design tools, a first week and how to get paid design tasks as a talent.",
    tags: ["make money online Nigeria", "graphic designer jobs Nigeria", "flyer design side hustle", "Canva jobs Nigeria"],
    short: "flyer designers create promo flyers, social posts and price lists that businesses share on WhatsApp and Instagram. Canva's free plan is enough to start if you have a good eye for layout. With us you start with a free entry task, then get paid design tasks.",
    work: "Every small business needs flyers: a sale, a new product, an event, opening hours. You get a brief with the text, logo and maybe photos, and turn it into a clean design with a clear headline, readable prices and the contact details people need. Good flyers are simple. The most common mistake is too much text in too many fonts.",
    skills: "- **Layout basics:** one main message, clear hierarchy, enough space.\n- **Typography:** two fonts at most, big enough to read on a phone.\n- **Free tools:** Canva, Photopea (free Photoshop-style editor in the browser), remove.bg for quick cutouts.\n- **Correct sizes:** square and portrait for social, A5/A4 for print.\n- **Proofreading:** a wrong phone number ruins a good design.",
    week: "- **Day 1:** sign up, sign in to Tech Faculty Work and read the entry task.\n- **Day 2:** redesign two flyers you have seen in your area, keeping the text but improving the layout.\n- **Day 3:** practise one print size and one Instagram size.\n- **Day 4:** do the entry task and check every word and number.\n- **Day 5:** submit, then save your practice pieces as a mini portfolio.",
    example: "A talent in Jos designs a weekend promo flyer for a phone accessories shop. He puts the discount in large type, uses the shop's two brand colours, keeps product photos on a clean background and places the address and WhatsApp number at the bottom where people expect them.",
    faqs: [["Do I need paid software?", "No. Canva's free plan and Photopea are enough to start."], ["Can I use any image I find online?", "No. Use the client's photos or images you are allowed to use."]],
  },
  {
    slug: "earn-as-ugc-creator-nigeria",
    service: "ugc-video-ads",
    role: "UGC Creator",
    description: "How to earn as a UGC creator in Nigeria: what user-generated content ads are, the phone and free tools you need, a first week and how to get paid tasks.",
    tags: ["make money online Nigeria", "UGC creator jobs Nigeria", "UGC content creator", "content creator side hustle"],
    short: "UGC creators record short, natural videos about a product, the kind a real customer would post, which brands use as ads. You need a decent phone camera, good light and a natural way of speaking. With us you start with a free entry task, then get paid UGC tasks.",
    work: "Brands find that honest-looking videos often perform better than polished adverts. A UGC creator follows a short brief: show the product, say what it does, react naturally, and end with a call to action. Videos are usually 15 to 45 seconds, filmed vertically on a phone. You do not need followers; brands pay for the video, not your audience. You must only say true things about the product and follow the brief.",
    skills: "- **Being natural on camera**, speaking clearly in English (and Pidgin or local languages if the brief asks).\n- **Good light:** a window or a cheap ring light.\n- **Clean sound:** quiet room, phone close to you.\n- **Free tools:** your phone camera and CapCut for trimming and captions.\n- **Following briefs exactly**, including what not to say.",
    week: "- **Day 1:** join, read the entry task.\n- **Day 2:** film three practice takes reviewing something you own, like a water bottle.\n- **Day 3:** watch them back and fix light, sound and pace.\n- **Day 4:** film the entry task in a tidy, well-lit spot.\n- **Day 5:** submit on Tech Faculty Work and note feedback.",
    example: "A talent in Benin City films a 30-second video for a hair cream: she opens with a relatable line about dry hair, shows the jar and texture up close, applies it, and ends with where to order, exactly as the brief described, without adding claims the brand did not make.",
    faqs: [["Do I need many followers?", "No. UGC is paid for the content, not your audience."], ["Must I show my face?", "Most UGC does, but some briefs are hands-only."]],
  },
  {
    slug: "earn-as-virtual-assistant-nigeria",
    service: "virtual-assistant-hourly",
    role: "Virtual Assistant",
    description: "How to earn as a virtual assistant in Nigeria: typical tasks, free tools, a first week and how to get paid virtual assistance tasks as a talent.",
    tags: ["make money online Nigeria", "virtual assistant jobs Nigeria", "remote admin jobs", "work from home Nigeria"],
    short: "virtual assistants handle admin for busy founders from their own phone or laptop: emails, scheduling, research, data, follow-ups. Reliability matters more than fancy skills. With us you start with a free entry task, then get paid VA tasks.",
    work: "A virtual assistant takes small but time-consuming work off a business owner's plate. Typical tasks include sorting an inbox, drafting replies, booking meetings, updating a spreadsheet, finding supplier contacts, preparing a simple report or following up customers. The best VAs are organised, careful with private information and clear in their updates.",
    skills: "- **Clear written English** and polite messages.\n- **Organisation:** checklists, deadlines, tidy files.\n- **Free tools:** Gmail, Google Calendar, Google Sheets and Docs, Trello or Notion free plans.\n- **Discretion:** never share client data.\n- **Steady internet** and a quiet work time each day.",
    week: "- **Day 1:** sign in to Tech Faculty Work and read the entry task.\n- **Day 2:** brush up on Google Sheets basics like sorting and filters.\n- **Day 3:** set up a simple to-do system for yourself.\n- **Day 4:** complete the entry task and write a short summary of what you did.\n- **Day 5:** submit and keep an eye on Tech Faculty Work for replies.",
    example: "A talent in Abeokuta is asked to find ten caterers in Ibadan with phone numbers and Instagram pages and put them in a sheet. She checks each contact is current, notes their price range where public, and adds a short summary at the top.",
    faqs: [["Do I need experience?", "Not formal experience. Careful work and good communication matter most."], ["Can I do this on a phone?", "Some tasks, yes, but a laptop makes spreadsheet work much easier."]],
  },
  {
    slug: "earn-from-data-entry-nigeria",
    service: "data-entry-spreadsheet",
    role: "Data Entry Assistant",
    seoTitle: "Earn From Data Entry in Nigeria | Tech Faculty NG",
    description: "How to earn from data entry and spreadsheet work in Nigeria: what the tasks are, free tools, a first week and how to get paid data entry tasks.",
    tags: ["make money online Nigeria", "data entry jobs Nigeria", "spreadsheet jobs online", "work from home Nigeria"],
    short: "data entry assistants copy, clean and organise information into spreadsheets accurately. If you are patient and careful, Google Sheets is all you need to start. With us you start with a free entry task, then get paid data entry tasks.",
    work: "Businesses collect information everywhere: paper forms, receipts, WhatsApp orders, PDFs, survey answers. Data entry turns that into neat rows and columns that can be searched and totalled. Tasks include typing records, cleaning duplicates, fixing formats (dates, phone numbers), and checking entries against a source. Accuracy beats speed every time.",
    skills: "- **Careful typing** and double-checking.\n- **Spreadsheet basics:** sorting, filters, find and replace, simple formulas like SUM.\n- **Free tools:** Google Sheets, Google Drive, LibreOffice Calc.\n- **Consistent formats:** one style for dates, names and phone numbers.\n- **Privacy:** data stays within the task.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** practise cleaning a messy list (try making one yourself with 50 fake names).\n- **Day 3:** learn TRIM, PROPER and remove duplicates in Sheets.\n- **Day 4:** do the entry task and check every row against the source.\n- **Day 5:** submit with a short note on anything unclear.",
    example: "A talent in Makurdi turns 60 photographed order slips into a sheet with date, customer, item, quantity and amount. He formats phone numbers the same way, flags two unreadable slips instead of guessing, and adds a total row.",
    faqs: [["Is typing speed important?", "Accuracy matters more. Speed comes with practice."], ["Do I need Excel?", "No. Google Sheets is free and works well."]],
  },
  {
    slug: "earn-as-transcriber-nigeria",
    service: "transcription",
    role: "Transcriber",
    description: "How to earn as a transcriber in Nigeria: what transcription work involves, free tools, a first week and how to get paid transcription tasks as a talent.",
    tags: ["make money online Nigeria", "transcription jobs Nigeria", "audio typing jobs", "work from home Nigeria"],
    short: "transcribers turn audio and video recordings into accurate written text. You need good listening skills, headphones and patience, and you can use free AI tools for a first draft that you then correct. With us you start with a free entry task, then get paid transcription tasks.",
    work: "Interviews, meetings, podcasts, sermons and training videos all need written versions. You listen and type exactly what is said, mark speakers, and follow the client's style, such as whether to remove filler words. Nigerian accents, mixed English and Pidgin, and background noise make human checking valuable even when AI does a first pass.",
    skills: "- **Strong listening** and good English spelling.\n- **Headphones** that block noise.\n- **Free tools:** Google Docs voice typing or free AI transcription tiers for a rough draft, and a media player that can slow audio down.\n- **Style rules:** timestamps, speaker labels, [inaudible] for unclear parts.\n- **Confidentiality** for recordings.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** transcribe five minutes of a public podcast and compare with its captions.\n- **Day 3:** practise speaker labels and timestamps.\n- **Day 4:** do the entry task, listening through a second time to correct errors.\n- **Day 5:** submit on Tech Faculty Work.",
    example: "A talent in Calabar transcribes a 15-minute customer interview. She uses an AI draft, then listens again at slower speed, fixes local place names, labels speakers as Interviewer and Customer, and marks two noisy seconds as [inaudible] rather than guessing.",
    faqs: [["Can I just use AI?", "AI helps with a draft, but you must check and correct it. Accuracy is the job."], ["Do I need a laptop?", "It is strongly recommended for long typing work."]],
  },
  {
    slug: "earn-as-social-media-manager-nigeria",
    service: "social-media-management",
    role: "Social Media Manager",
    seoTitle: "Earn as a Social Media Manager in Nigeria | Tech Faculty NG",
    description: "How to earn managing social media in Nigeria: what the work involves, free tools, a first week and how to get paid social media tasks as a talent.",
    tags: ["make money online Nigeria", "social media manager jobs Nigeria", "Instagram manager side hustle", "remote marketing jobs"],
    short: "social media managers plan, create and post content for businesses and reply to their followers. If you already understand Instagram, Facebook or TikTok and can write well, you can start with free tools. With us you start with a free entry task, then get paid tasks.",
    work: "Small businesses know they should post regularly but rarely have time. A social media manager plans a week of posts, writes captions, prepares or sources graphics and short videos, schedules them, and replies to comments in the brand's voice. They also report simply on what worked, such as which posts brought WhatsApp enquiries.",
    skills: "- **Good captions:** short, clear, with a call to action.\n- **Platform knowledge:** formats, sizes and what each audience likes.\n- **Free tools:** Meta Business Suite for scheduling Facebook and Instagram, Canva, CapCut, Google Sheets for a content calendar.\n- **Brand voice:** writing like the business, not like you.\n- **Polite customer replies.**",
    week: "- **Day 1:** sign in to Tech Faculty Work and read the entry task.\n- **Day 2:** make a one-week content plan for an imaginary shoe shop in Aba.\n- **Day 3:** write five captions and design two posts in Canva.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and review feedback.",
    example: "A talent in Asaba plans a week for a small gym: a member transformation post (with permission), a short workout Reel, a class timetable graphic and two story polls. Each caption ends with how to book a free trial session.",
    faqs: [["Do I need my own big following?", "No. What matters is the quality and consistency of the work."], ["Will I get client passwords?", "Access is shared securely when needed, never by posting passwords in chats."]],
  },
  {
    slug: "earn-as-app-tester-nigeria",
    service: "mobile-app-testing",
    role: "App Tester",
    description: "How to earn as a mobile app tester in Nigeria: what testing involves, the phone and free tools you need, a first week and how to get paid testing tasks.",
    tags: ["make money online Nigeria", "app tester jobs Nigeria", "mobile app testing side hustle", "QA testing jobs"],
    short: "app testers use new apps the way real customers would and report bugs clearly so developers can fix them. An Android phone or iPhone and an eye for detail are enough to start. With us you start with a free entry task, then get paid testing tasks.",
    work: "Before an app launches, someone must try signing up, paying, uploading, logging out, losing network and coming back. Testers follow a test plan or explore freely, then write bug reports: what you did, what you expected, what happened, on which phone, with screenshots or a screen recording. Clear reports are worth more than many vague ones.",
    skills: "- **Attention to detail** and curiosity.\n- **Clear writing:** steps to reproduce a bug.\n- **Free tools:** your phone's screen recorder and screenshots, Google Sheets or Docs for reports.\n- **Basic device knowledge:** Android version, phone model, app version.\n- **Patience** to repeat steps.",
    week: "- **Day 1:** join, read the entry task and test instructions.\n- **Day 2:** practise by testing an app you use daily and writing two sample bug reports.\n- **Day 3:** learn to record your screen and find your phone's software version.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit reports on Tech Faculty Work.",
    example: "A talent in Ibadan tests a delivery app's checkout and finds that switching to mobile data mid-payment leaves the order stuck. Her report lists the steps, her phone model, the app version and a 20-second screen recording.",
    faqs: [["Do I need to know coding?", "No. Testing from a user's point of view needs no coding."], ["Do old phones help?", "Yes. Testing on everyday phones is useful."]],
  },
  {
    slug: "earn-as-website-usability-tester-nigeria",
    service: "website-usability-testing",
    role: "Website Usability Tester",
    seoTitle: "Earn as a Usability Tester in Nigeria | Tech Faculty NG",
    description: "How to earn as a website usability tester in Nigeria: what the work is, the free tools you need, a first week and how to get paid testing tasks as a talent.",
    tags: ["make money online Nigeria", "usability testing jobs", "website tester Nigeria", "user testing side hustle"],
    short: "usability testers try websites as a normal visitor and say, honestly and clearly, where they got confused or stuck. You need a phone or laptop and the ability to explain your thinking. With us you start with a free entry task, then get paid testing tasks.",
    work: "A website can work perfectly and still lose customers because the button is hard to find or the price is unclear. You are given simple goals, like 'find the price and book a consultation', and you record or write what you see, think and feel as you try. The value is your honest first impression, not technical knowledge.",
    skills: "- **Thinking aloud** and describing what confuses you.\n- **Honesty:** do not pretend things are easy.\n- **Free tools:** your phone or laptop screen recorder, Google Docs for notes.\n- **Clear summaries:** top three problems, in order.\n- **Testing on mobile data**, as most Nigerian visitors browse.",
    week: "- **Day 1:** sign in to Tech Faculty Work and read the entry task.\n- **Day 2:** practise on a website you have never used and note where you hesitate.\n- **Day 3:** record yourself thinking aloud for five minutes.\n- **Day 4:** do the entry task.\n- **Day 5:** submit your recording and summary.",
    example: "A talent in Ado-Ekiti tries to book a cleaning service on a company's site. He records that the price only appears after filling a long form, the phone number is hidden in the footer, and the booking button looks like plain text on his phone.",
    faqs: [["Do I need design knowledge?", "No. Your normal-visitor view is exactly what clients need."], ["Phone or laptop?", "Either, depending on the brief. Many tasks are on phones."]],
  },
  {
    slug: "earn-as-lead-researcher-nigeria",
    service: "lead-generation",
    role: "Lead Researcher",
    description: "How to earn as a lead researcher in Nigeria: what lead generation involves, free research tools, a first week and how to get paid lead list tasks.",
    tags: ["make money online Nigeria", "lead generation jobs Nigeria", "lead researcher side hustle", "online research jobs"],
    short: "lead researchers find real businesses that match a client's target customer and collect public contact details into a clean list. You need patience, a browser and Google Sheets. With us you start with a free entry task, then get paid lead list tasks.",
    work: "Sales teams need lists like 'pharmacies in Port Harcourt with a phone number and Instagram' or 'private schools in Abuja with an email'. You search Google Maps, directories, websites and social pages, check details are current, and fill a sheet in the format requested. Quality means no duplicates, no dead numbers and no made-up entries.",
    skills: "- **Search skill:** Google Maps, Google search operators, social media search.\n- **Checking:** is the business still open? Is the number on the latest post?\n- **Free tools:** Google Sheets, Google Maps, LinkedIn's free search.\n- **Neat formats** and consistent columns.\n- **Using only public business contact details.**",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** practise building a list of 15 bakeries in your city.\n- **Day 3:** learn to remove duplicates and check numbers against recent posts.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with a note on your sources.",
    example: "A talent in Uyo builds a list of 30 hotels in Calabar and Uyo with name, area, phone, email, website and Instagram. She marks two with no public phone instead of inventing one and removes three that had closed.",
    faqs: [["Can I use paid data tools?", "Not needed. Free public sources are enough for most tasks."], ["Is personal data allowed?", "Stick to public business contact details as the brief describes."]],
  },
  {
    slug: "earn-as-field-marketing-rep-nigeria",
    service: "door-to-door-marketing",
    role: "Field Marketing Rep",
    description: "How to earn as a field marketing rep in Nigeria: what door-to-door marketing involves, what you need, a first week and how to get paid field tasks as a talent.",
    tags: ["make money Nigeria", "field marketing jobs Nigeria", "door to door marketing jobs", "sales rep side hustle"],
    short: "field marketing reps visit shops and offices in their area to introduce a product, collect contacts and book follow-ups. If you are confident talking to people and know your city, you can start with just your phone. With us you start with a free entry task, then get paid field tasks.",
    work: "Some customers are easiest to reach face to face: pharmacies, supermarkets, salons, schools, offices. You get a short brief and pitch, visit the agreed type of business in your area, speak to the right person politely, and log each visit: business name, contact, interest level and next step. You do not collect payments; you open doors for the client's follow-up.",
    skills: "- **Confidence and courtesy**, and taking 'no' politely.\n- **Local knowledge** of streets and markets.\n- **Free tools:** your phone, WhatsApp, Google Sheets or a form for logging visits.\n- **Honesty:** only promise what the brief allows.\n- **Safety sense:** work in daylight and familiar areas.",
    week: "- **Day 1:** sign in to Tech Faculty Work and read the entry task.\n- **Day 2:** practise the 30-second pitch aloud until it sounds natural.\n- **Day 3:** map ten nearby businesses of the target type.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit your log and photos if asked.",
    example: "A talent in Onitsha visits supermarkets on one street to introduce a bottled water brand. She logs the manager's name and number, whether they stock competitors, and the best time to call, and flags three that asked for samples.",
    faqs: [["Do I sell and collect money?", "No. You introduce and collect contacts; payments go to the client's official channels."], ["Which cities?", "Tasks depend on where clients need reps. Sign up with your real location."]],
  },
  {
    slug: "earn-from-flyer-distribution-nigeria",
    service: "flyer-distribution",
    role: "Flyer Distributor",
    seoTitle: "Earn From Flyer Distribution in Nigeria | Tech Faculty NG",
    description: "How to earn from flyer distribution in Nigeria: what the work involves, what you need, a first week and how to get paid flyer distribution tasks as a talent.",
    tags: ["make money Nigeria", "flyer distribution jobs Nigeria", "street marketing jobs", "part time jobs Nigeria"],
    short: "flyer distributors hand out flyers in agreed areas such as markets, campuses and busy streets, and send proof of where they went. You need reliability, comfortable shoes and a phone for photos. With us you start with a free entry task, then get paid distribution tasks.",
    work: "Flyers still work for restaurants, schools, events and local services. You collect or receive flyers, go to the locations in the brief at the agreed times, hand them out politely to the right people, and report with photos and locations. Clients pay for real distribution, so never dump flyers or claim places you did not go.",
    skills: "- **Reliability** and good time-keeping.\n- **Friendly approach:** a smile and a one-line explanation.\n- **Free tools:** your phone camera and Google Maps for location proof, WhatsApp for updates.\n- **Respect for rules:** some estates, offices and markets need permission.\n- **Basic safety:** stay in busy, familiar places.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** walk your planned area and note the busiest times.\n- **Day 3:** practise your one-line explanation.\n- **Day 4:** complete the entry task with photo proof.\n- **Day 5:** submit your report on Tech Faculty Work.",
    example: "A talent in Nsukka distributes a new eatery's flyers around campus gates between lectures. He sends timed photos at each gate, notes students asking about delivery, and returns 20 leftover flyers instead of dumping them.",
    faqs: [["Do I need experience?", "No, just reliability and honesty."], ["How is distribution checked?", "Through your photos, locations and the client's feedback."]],
  },
  {
    slug: "earn-as-mystery-shopper-nigeria",
    service: "mystery-shopping",
    role: "Mystery Shopper",
    description: "How to earn as a mystery shopper in Nigeria: what mystery shopping involves, what you need, a first week and how to get paid mystery shopping tasks.",
    tags: ["make money Nigeria", "mystery shopper jobs Nigeria", "mystery shopping Lagos", "part time jobs Nigeria"],
    short: "mystery shoppers visit or call a business as a normal customer and report honestly on the experience: welcome, waiting time, product knowledge, cleanliness. You need a good memory and clear writing. With us you start with a free entry task, then get paid shopping tasks.",
    work: "Business owners cannot always see how staff treat customers when they are away. You follow a checklist: visit a branch, ask certain questions, perhaps make a small purchase, and observe. Afterwards you fill a report with facts, times and fair comments. You stay discreet and never record people where it is not allowed.",
    skills: "- **Observation and memory:** times, names on badges, what was said.\n- **Fair, factual writing**, not insults.\n- **Free tools:** your phone's notes and clock, Google Forms or Docs for the report.\n- **Discretion:** act like a normal customer.\n- **Following the brief** exactly, including which branch and when.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** practise by visiting a shop and writing a short factual report from memory.\n- **Day 3:** compare your notes with what you remember a day later.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit your report quickly while details are fresh.",
    example: "A talent in Kaduna visits a phone repair shop as a customer, notes she waited six minutes before being greeted, records that the technician explained the price clearly, and that the receipt had no shop address.",
    faqs: [["Do I keep purchases?", "It depends on the brief; it will say."], ["Can I review a business I dislike?", "Stay fair and factual, whatever your personal view."]],
  },
  {
    slug: "earn-as-survey-field-agent-nigeria",
    service: "market-survey",
    role: "Survey Field Agent",
    description: "How to earn as a survey field agent in Nigeria: what market survey work involves, free tools, a first week and how to get paid survey tasks as a talent.",
    tags: ["make money Nigeria", "survey jobs Nigeria", "field agent jobs Nigeria", "market research jobs"],
    short: "survey field agents ask real people a set of questions in person or by phone and record the answers accurately. You need patience, politeness and a phone. With us you start with a free entry task, then get paid survey tasks.",
    work: "Businesses want to know what customers think before launching products or changing prices. You get a questionnaire, a target group and an area, approach people respectfully, explain the survey, ask for consent, ask questions exactly as written and record answers in a form. Honest data matters most; never fill in answers yourself.",
    skills: "- **Polite approach** and clear explanation.\n- **Asking without leading:** read questions as written.\n- **Free tools:** Google Forms or KoboToolbox on your phone.\n- **Local languages** help in many areas.\n- **Respect for consent and privacy.**",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** practise the questionnaire with friends.\n- **Day 3:** learn the form tool offline mode if your area has poor network.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and note any confusing questions.",
    example: "A talent in Kano surveys market traders about how they accept payments. She asks each question in Hausa or English as the trader prefers, records answers in the form immediately, and notes three traders who declined.",
    faqs: [["Can I survey online?", "Some tasks are by phone; others must be in person. The brief says which."], ["What if someone refuses?", "Thank them and move on. Never pressure anyone."]],
  },
  {
    slug: "earn-as-seo-article-writer-nigeria",
    service: "seo-blog-articles",
    role: "SEO Article Writer",
    description: "How to earn as an SEO article writer in Nigeria: what SEO writing involves, free tools, a first week and how to get paid writing tasks as a talent.",
    tags: ["make money online Nigeria", "content writer jobs Nigeria", "SEO writer side hustle", "blog writing jobs"],
    short: "SEO article writers write helpful blog posts that answer what people search on Google, so businesses get found. You need clear English, research skill and honesty about facts. With us you start with a free entry task, then get paid writing tasks.",
    work: "A business wants to appear for searches like 'how much is solar installation in Abuja'. You research the question, read what already ranks, then write a clear, original article that answers it better: a short answer up top, practical steps, local examples and an FAQ. You never copy, and you never invent statistics or quotes.",
    skills: "- **Clear writing:** short sentences, simple words, good structure.\n- **Research:** reliable sources, checking dates.\n- **Free tools:** Google Docs, Google search and 'People also ask', Hemingway Editor's free web version, a grammar checker.\n- **Basic SEO:** titles, headings, keyword in natural places.\n- **Honesty:** no made-up figures.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** pick a local question and study the top three results.\n- **Day 3:** write a 500-word practice article with a short answer and FAQ.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with your sources listed.",
    example: "A talent in Enugu writes about choosing a laptop for university. He starts with a direct answer, compares specs in plain words, adds tips for buying in Nigerian markets and links only to sources he checked.",
    faqs: [["Can I use AI to write?", "Follow the brief. Any draft must be checked, fact-checked and made genuinely useful by you."], ["Do I need a degree?", "No. Clear, accurate writing is what counts."]],
  },
  {
    slug: "earn-as-copywriter-nigeria",
    service: "copywriting",
    role: "Copywriter",
    description: "How to earn as a copywriter in Nigeria: what copywriting is, free tools, a first week and how to get paid copywriting tasks as a Tech Faculty talent.",
    tags: ["make money online Nigeria", "copywriter jobs Nigeria", "copywriting side hustle", "freelance writing Nigeria"],
    short: "copywriters write words that make people act: ad captions, website text, product descriptions, WhatsApp broadcasts. You need clear English and an understanding of customers. With us you start with a free entry task, then get paid copywriting tasks.",
    work: "Copy is short writing with a job to do. A homepage headline must say what a business does in seconds; a product description must answer the buyer's questions; an ad must stop the scroll. You read the brief, understand the customer, write a few options and polish the best. Good copy is honest and specific, never exaggerated.",
    skills: "- **Customer empathy:** what do they worry about?\n- **Brevity:** cutting every unnecessary word.\n- **Free tools:** Google Docs, Hemingway Editor web version, a thesaurus.\n- **Variety:** writing several headline options.\n- **Truthfulness:** no claims the business cannot back up.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** rewrite three local business Instagram bios to be clearer.\n- **Day 3:** write ten headline options for one imaginary product.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and study feedback.",
    example: "A talent in Port Harcourt writes product descriptions for a shoe seller. Instead of 'quality shoes', she writes the material, sizes, what outfits they suit and the delivery time, ending with how to order on WhatsApp.",
    faqs: [["Copywriting or content writing?", "Copy is short and persuasive; content is longer and informative. Many talents do both."], ["Do I need marketing training?", "No. Practice and feedback teach most of it."]],
  },
  {
    slug: "earn-as-customer-support-agent-nigeria",
    service: "customer-support-replies",
    role: "Customer Support Agent",
    seoTitle: "Earn as a Customer Support Agent Nigeria | Tech Faculty NG",
    description: "How to earn doing customer support replies in Nigeria: what the work involves, free tools, a first week and how to get paid support tasks as a talent.",
    tags: ["make money online Nigeria", "customer support jobs Nigeria", "remote customer service jobs", "work from home Nigeria"],
    short: "customer support agents answer customer messages by chat, email or social DMs politely, quickly and accurately. You need patience, good written English and a calm tone. With us you start with a free entry task, then get paid support tasks.",
    work: "Businesses lose customers when messages go unanswered. You reply to questions about prices, delivery, orders and complaints using the business's information and tone, escalate what you cannot answer, and log what happened. You never invent policies or promise refunds the business has not approved.",
    skills: "- **Calm, polite writing**, even with angry customers.\n- **Accuracy:** answers only from the business's information.\n- **Free tools:** WhatsApp Business quick replies, Gmail, Google Sheets for logs.\n- **Escalation:** knowing when to pass a message on.\n- **Typing speed** with care.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** write sample replies to ten common questions for an imaginary online store.\n- **Day 3:** practise calm replies to a complaint.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and review feedback.",
    example: "A talent in Akure replies to a customer asking why her order is late. He apologises, checks the order sheet, gives the delivery date from the dispatch note, and flags the case to the owner as the brief instructs.",
    faqs: [["Are there night shifts?", "Task timing depends on the brief; choose ones that fit you."], ["Do I need call-centre experience?", "No. Good written manners and accuracy matter most."]],
  },
  {
    slug: "earn-as-youtube-video-editor-nigeria",
    service: "youtube-video-editing",
    role: "YouTube Video Editor",
    seoTitle: "Earn as a YouTube Video Editor in Nigeria | Tech Faculty NG",
    description: "How to earn editing YouTube videos in Nigeria: what the work involves, free editing software, a first week and how to get paid editing tasks as a talent.",
    tags: ["make money online Nigeria", "YouTube video editor jobs", "video editing side hustle", "video editor jobs Nigeria"],
    short: "YouTube editors turn long raw recordings into watchable videos with clean cuts, sound, titles and B-roll. You need a laptop and patience, and DaVinci Resolve is free. With us you start with a free entry task, then get paid editing tasks.",
    work: "Creators, churches, coaches and businesses record talks, tutorials and vlogs. You remove mistakes and long pauses, balance the sound, add titles, lower-thirds, simple graphics and B-roll, and export in the right settings. The goal is to keep viewers watching without making the edit distracting.",
    skills: "- **Story sense:** keep what moves the video forward.\n- **Audio cleanup:** levels and basic noise reduction.\n- **Free tools:** DaVinci Resolve or CapCut desktop, Audacity for audio, Canva for title cards.\n- **File handling:** large files, organised folders.\n- **A laptop** with enough storage.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** learn basic cuts and audio levels in DaVinci Resolve.\n- **Day 3:** edit a five-minute practice video from your own recording.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and note feedback.",
    example: "A talent in Owerri edits a 20-minute tutorial into 12 minutes, removing restarts, adding section titles, cleaning a fan noise and inserting screen captures where the speaker mentions them.",
    faqs: [["Can I do this on a phone?", "Long-form editing really needs a laptop."], ["Is internet usage high?", "Downloads and uploads can be large; plan your data."]],
  },
  {
    slug: "earn-as-youtube-thumbnail-designer-nigeria",
    service: "youtube-thumbnail-design",
    role: "YouTube Thumbnail Designer",
    seoTitle: "Earn as a Thumbnail Designer in Nigeria | Tech Faculty NG",
    description: "How to earn as a YouTube thumbnail designer in Nigeria: what the work is, free design tools, a first week and how to get paid thumbnail design tasks.",
    tags: ["make money online Nigeria", "thumbnail designer jobs", "YouTube thumbnail design", "graphic design side hustle"],
    short: "thumbnail designers make the small image that decides whether people click a YouTube video. Bold, simple and readable at a tiny size is the skill. With us you start with a free entry task, then get paid thumbnail tasks.",
    work: "You get a video title, screenshots or photos and the channel's style, then design a 1280×720 thumbnail with a clear subject, a few big words at most and strong contrast. Thumbnails must be honest about the video; misleading ones hurt the channel.",
    skills: "- **Simplicity:** one subject, few words.\n- **Contrast and colour** that stand out on a phone.\n- **Free tools:** Canva, Photopea, remove.bg.\n- **Face cutouts and clean edges.**\n- **Checking at small size** before submitting.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** redesign three thumbnails from Nigerian channels you watch.\n- **Day 3:** test them at phone size beside real ones.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit two variations if the brief allows.",
    example: "A talent in Ilorin designs a thumbnail for a 'budget phones under ₦150,000' video: the creator's surprised face cut out on the right, three phones on the left and the short text 'BEST BUDGET?', readable even at the size of a fingernail.",
    faqs: [["How many words should a thumbnail have?", "Usually very few, often three or fewer."], ["Do I need Photoshop?", "No. Photopea and Canva are free."]],
  },
  {
    slug: "earn-as-voiceover-artist-nigeria",
    service: "voiceover-recording",
    role: "Voiceover Artist",
    description: "How to earn as a voiceover artist in Nigeria: what voiceover work involves, free recording tools, a first week and how to get paid voiceover tasks.",
    tags: ["make money online Nigeria", "voiceover jobs Nigeria", "voice acting side hustle", "voice over artist Nigeria"],
    short: "voiceover artists record clear, natural narration for adverts, explainers and training videos. A quiet room, a phone or USB microphone and free editing software are enough to start. With us you start with a free entry task, then get paid voiceover tasks.",
    work: "You receive a script and notes on tone, such as warm, energetic or formal, and record it cleanly. You edit out breaths and mistakes, keep levels even, and deliver in the format requested. Nigerian businesses often want English with a natural local accent, and sometimes Pidgin, Yoruba, Igbo or Hausa.",
    skills: "- **Clear, natural delivery** and good pronunciation.\n- **A quiet space:** a wardrobe full of clothes is a common home booth.\n- **Free tools:** Audacity for recording and editing, your phone's voice recorder as a start.\n- **Following direction** on tone and pace.\n- **Local languages** are a plus.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** record a 30-second advert script three ways: warm, energetic, formal.\n- **Day 3:** learn noise reduction and normalising in Audacity.\n- **Day 4:** record the entry task.\n- **Day 5:** submit a clean file.",
    example: "A talent in Ibadan records a 40-second explainer for a savings app in English and Yoruba. She records in her wardrobe, removes two mouth clicks, matches the timing notes and labels the files clearly.",
    faqs: [["Do I need an expensive microphone?", "Not to start. A quiet room matters more."], ["Can I use AI voices?", "Not when the task asks for your real voice."]],
  },
  {
    slug: "earn-as-podcast-editor-nigeria",
    service: "podcast-editing",
    role: "Podcast Editor",
    description: "How to earn as a podcast editor in Nigeria: what podcast editing involves, free audio tools, a first week and how to get paid editing tasks as a talent.",
    tags: ["make money online Nigeria", "podcast editor jobs", "audio editing side hustle", "podcast editing Nigeria"],
    short: "podcast editors clean up recorded conversations so they sound professional: removing mistakes, evening out voices, adding intro music. Good headphones and free Audacity are enough to start. With us you start with a free entry task, then get paid editing tasks.",
    work: "Podcasters record long conversations, often in noisy rooms or over calls. You cut false starts and long pauses, reduce background noise, balance the hosts' volumes, add the intro and outro, and export at the requested quality. Sometimes you also make short clips for social media.",
    skills: "- **Careful listening** with headphones.\n- **Audio basics:** levels, noise reduction, compression.\n- **Free tools:** Audacity, and CapCut for video podcast clips.\n- **Keeping meaning:** cut filler, not content.\n- **Organised file naming.**",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** record a ten-minute chat with a friend and edit it.\n- **Day 3:** practise noise reduction and volume balancing.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with short notes on what you changed.",
    example: "A talent in Lokoja edits a 45-minute business podcast recorded on two phones. He syncs the tracks, reduces generator hum, balances a quiet guest, removes a dropped call and adds the show's intro music.",
    faqs: [["Do I need studio equipment?", "No. Good headphones and free software are enough."], ["Video podcasts too?", "Some tasks include video; the brief says."]],
  },
  {
    slug: "earn-as-bookkeeping-assistant-nigeria",
    service: "bookkeeping-entries",
    role: "Bookkeeping Assistant",
    seoTitle: "Earn as a Bookkeeping Assistant Nigeria | Tech Faculty NG",
    description: "How to earn as a bookkeeping assistant in Nigeria: what bookkeeping entries involve, free tools, a first week and how to get paid bookkeeping tasks.",
    tags: ["make money online Nigeria", "bookkeeping jobs Nigeria", "accounting side hustle", "remote bookkeeping jobs"],
    short: "bookkeeping assistants record a business's sales and expenses neatly from statements and receipts, and check them against the bank. If you are careful with numbers and know spreadsheets, you can start. With us you start with a free entry task, then get paid bookkeeping tasks.",
    work: "Small businesses send bank statements, POS reports and receipt photos. You enter each transaction with date, description, category and amount, flag anything unclear, and reconcile the totals with the bank balance. You do not file taxes or give financial advice; you keep the records clean so the owner or accountant can.",
    skills: "- **Number accuracy** and patience.\n- **Basic accounting sense:** money in, money out, categories.\n- **Free tools:** Google Sheets, Wave's free accounting tier, LibreOffice Calc.\n- **Reconciliation:** matching records to statements.\n- **Strict confidentiality.**",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** build a simple cash book in Sheets with categories.\n- **Day 3:** practise entering a sample bank statement and reconciling it.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with a list of unclear items.",
    example: "A talent in Abuja records a month of a salon's transactions: POS payments, transfers, product purchases and rent. She categorises each, notices three bank charges missing from the owner's notes, and the totals match the statement.",
    faqs: [["Do I need an accounting degree?", "No, but you must be careful and comfortable with numbers."], ["Do I file taxes?", "No. That is for qualified accountants."]],
  },
  {
    slug: "earn-as-translator-nigeria",
    service: "translation",
    role: "Translator",
    description: "How to earn as a translator in Nigeria: what translation work involves, free tools, a first week and how to get paid translation tasks as a talent.",
    tags: ["make money online Nigeria", "translator jobs Nigeria", "Yoruba Igbo Hausa translation", "translation side hustle"],
    short: "translators turn text from one language into another so it reads naturally, for example English to Yoruba, Igbo, Hausa, Pidgin or French. You need real fluency in both languages. With us you start with a free entry task, then get paid translation tasks.",
    work: "Businesses want flyers, product labels, WhatsApp messages, scripts and forms in the languages their customers speak. You translate meaning, not word for word, keep the tone, check names and numbers, and flag phrases that do not translate well. Machine translation can help with a draft, but fluent human checking is the job.",
    skills: "- **Fluency** in both languages, including local expressions.\n- **Accuracy** with numbers, names and instructions.\n- **Free tools:** Google Docs, Google Translate only as a rough check, online dictionaries.\n- **Correct spelling and tone marks** where the language uses them.\n- **Cultural sense:** what sounds respectful.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** translate a short flyer into your language and ask a fluent friend to read it.\n- **Day 3:** compare with a machine translation and note where it fails.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with notes on any tricky phrases.",
    example: "A talent in Ogbomoso translates a health clinic's opening-hours poster into Yoruba with correct tone marks, keeps the phone number and times exactly, and suggests a more natural phrase for 'walk-ins welcome'.",
    faqs: [["Which languages are needed?", "It depends on client tasks; list all your fluent languages when you sign up."], ["Can I rely on Google Translate?", "No. It can be a rough check, but the translation must be yours."]],
  },
  {
    slug: "earn-as-cv-writer-nigeria",
    service: "cv-linkedin-writing",
    role: "CV Writer",
    description: "How to earn as a CV and LinkedIn writer in Nigeria: what the work involves, free tools, a first week and how to get paid CV writing tasks as a talent.",
    tags: ["make money online Nigeria", "CV writer jobs Nigeria", "resume writing side hustle", "LinkedIn profile writer"],
    short: "CV writers turn people's messy career details into clear, honest CVs and LinkedIn profiles that recruiters can read in seconds. You need strong writing and an understanding of what employers look for. With us you start with a free entry task, then get paid CV tasks.",
    work: "You receive a client's old CV, background and target role. You restructure it, write a short summary, turn duties into achievement bullet points using only real facts, match skills to the role, and format it cleanly. Often you also write a LinkedIn headline and About section in the same voice.",
    skills: "- **Clear, concise writing.**\n- **Knowing what recruiters scan for.**\n- **Free tools:** Google Docs templates, Canva for simple layouts, LinkedIn itself.\n- **ATS-friendly formatting:** no text hidden in images.\n- **Honesty:** never invent jobs or results.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** rewrite your own CV using action-and-result bullets.\n- **Day 3:** compare job adverts for one role and list the common skills.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit and review feedback.",
    example: "A talent in Ilorin rewrites a nurse's CV for a hospital role abroad. She moves certifications to the top, replaces 'responsible for patients' with specific duties the client confirmed, and removes state of origin and marital status.",
    faqs: [["Do I need HR experience?", "No, but reading many job adverts helps."], ["Can I add things to make a CV stronger?", "Only facts the client confirms. Never invent."]],
  },
  {
    slug: "earn-as-google-business-profile-specialist-nigeria",
    service: "google-business-profile-setup",
    role: "Google Business Profile Specialist",
    seoTitle: "Earn as a Google Business Profile Expert | Tech Faculty NG",
    description: "How to earn setting up Google Business Profiles in Nigeria: what the work is, free tools, a first week and how to get paid Google listing tasks as a talent.",
    tags: ["make money online Nigeria", "Google Business Profile jobs", "local SEO side hustle", "Google Maps listing jobs"],
    short: "Google Business Profile specialists help businesses appear on Google Maps with complete, accurate listings: name, category, hours, photos and verification. You need care, local knowledge and patience with Google's rules. With us you start with a free entry task, then get paid listing tasks.",
    work: "Many Nigerian businesses are missing from Google Maps or have half-empty listings. You set up or improve the profile with the owner's real details, choose the right category, add hours, services and photos, guide them through verification (often a short video), and share a review link. You never stuff keywords into names or post fake reviews; Google suspends profiles for that.",
    skills: "- **Accuracy** with addresses, phone numbers and hours.\n- **Knowing Google's guidelines** for names and categories.\n- **Free tools:** Google Business Profile, Google Maps, Canva for cover images.\n- **Clear instructions** for owners recording verification videos.\n- **Patience** with verification delays.",
    week: "- **Day 1:** join and read the entry task.\n- **Day 2:** read Google's guidelines for representing your business.\n- **Day 3:** audit three local listings and note what is missing.\n- **Day 4:** complete the entry task.\n- **Day 5:** submit with a checklist of what you did.",
    example: "A talent in Awka improves a printing press listing: corrects the category, adds opening hours, uploads ten real photos, lists services, and writes simple steps for the owner's verification video showing the signboard and shop interior.",
    faqs: [["Do I need the owner's Google password?", "No. Use manager access or guide the owner; never ask for passwords."], ["Can I add reviews?", "Never. Only real customers should leave reviews."]],
  },
];

const sideHustleGuidePosts: BlogPost[] = guides.map(make);

export default sideHustleGuidePosts;
