import type { BlogPost } from "@/types/blog";
import { trustGuideToPost, type TrustGuide } from "./talentTrustPosts";

// Search-intent guides for "micro tasks" queries. Each ends at /talent sign-up.
// Kept separate from talentTrustPosts so the five trust guides keep their own angle
// (no activation fee, fake apps, ₦5,000+ tasks, field work, AI training).
const guides: TrustGuide[] = [
  {
    slug: "micro-tasks-in-nigeria",
    title: "Micro Tasks in Nigeria: What They Are and How to Start",
    seoTitle: "Micro Tasks in Nigeria: How to Start | Tech Faculty NG",
    description: "A plain guide to micro tasks in Nigeria: the common types, what each one pays for, the skills you need and how to start from your phone.",
    tags: ["micro tasks in Nigeria", "micro tasks Nigeria", "microtask websites Nigeria", "online tasks Nigeria"],
    short: "micro tasks are small pieces of work, usually minutes to a few hours long, that a business pays for one at a time: testing an app, posting an advert, checking data, writing a caption. You can start from a phone. The key is to pick tasks with a clear brief and a clear review step, and never pay to unlock them.",
    body: `## What counts as a micro task

A micro task is one small, finished piece of work with a clear result. The business does not hire you for a month. It pays for one output, checks it, and pays again for the next one. That is why micro tasks suit students, people between jobs and anyone who wants extra income around another commitment.

## Common micro tasks in Nigeria

- **Social and promotion tasks.** Following a page, sharing a post to a WhatsApp status or group, or posting a short review where the platform allows it. These are quick but usually pay the least.
- **App and website testing.** Installing an app, following test steps and reporting what broke, with screenshots. Clear, honest bug reports are valued.
- **Data tasks.** Checking a list of businesses, cleaning a spreadsheet, finding phone numbers or opening hours from public sources.
- **Writing tasks.** Product captions, short descriptions, simple translations into Igbo, Yoruba or Hausa.
- **Local field tasks.** Visiting shops to confirm details, taking photos for a listing or handing out flyers in your area.
- **Small creative tasks.** A short video edit, a flyer, a thumbnail.

## Simple tasks versus skill tasks

The quickest tasks (likes, follows, shares) are open to almost everyone, so they pay small amounts each. Tasks that need care or a skill (testing, data checks, writing, design) pay more per task because fewer people do them well. A good plan is to start with simple tasks to learn how briefs and reviews work, then move to one skill area and get better at it.

## How to start from your phone

1. Pick one task type from the list above that fits your phone and your data budget.
2. Read the brief twice. Note the deadline and what "done" means.
3. Do the work, take screenshots as proof, and submit through the channel the brief names.
4. Read the feedback. If a correction is needed, fix it quickly and resubmit.

Keep a simple record of each task: the date, what you did, and whether it was approved and paid.`,
    faqs: [
      ["Do I need a laptop for micro tasks?", "No. Many starter tasks work on a phone. Some later tasks, such as spreadsheet work or video editing, are easier on a laptop."],
      ["How much can I earn from micro tasks?", "It depends on the tasks available, your level and how much of your work is approved. Treat it as extra income, not a fixed wage."],
    ],
    next: "See the types of work in our [side hustles directory](/side-hustles), then **[sign up as a talent at /talent](/talent)** and do your first free entry task from your phone.",
  },
  {
    slug: "micro-jobs-that-pay-in-nigeria",
    title: "Micro Jobs That Pay in Nigeria: 12 Ideas by Skill Level",
    seoTitle: "Micro Jobs That Pay in Nigeria (12 Ideas) | Tech Faculty NG",
    description: "Twelve micro jobs that pay in Nigeria, grouped from beginner to skilled, with what each needs and how to move up to better-paid work.",
    tags: ["micro jobs that pay in Nigeria", "micro jobs Nigeria", "small online jobs Nigeria", "part-time jobs Nigeria"],
    short: "micro jobs that pay in Nigeria range from quick social tasks anyone can do to skilled work like app testing, data cleaning and short video edits. The beginner jobs are easy to get but pay little each; the skilled ones pay more per task. Start simple, then pick one skill and grow it.",
    body: `## Beginner micro jobs (no special skill)

1. **Status and group shares.** Post an approved advert or flyer to your WhatsApp status and groups, then send screenshots as proof.
2. **Page follows and engagement.** Follow or engage with a business page as the brief asks.
3. **Simple surveys and feedback.** Answer questions about a product or service you actually used.
4. **Business listing checks.** Confirm that a shop's name, phone number and address are correct.

## Intermediate micro jobs (some care or practice)

5. **App testing.** Follow test steps on your phone and report bugs with screenshots and the exact steps.
6. **Data entry and cleanup.** Fix spelling, remove duplicates and fill gaps in a spreadsheet.
7. **Lead lists.** Find businesses in a city that fit a description and record their public contact details.
8. **Captions and short descriptions.** Write clear, honest product or social media captions.

## Skilled micro jobs (better pay per task)

9. **Short video edits.** Cut and caption a 30–60 second video in CapCut or a similar app, using its licensed music library where needed.
10. **Flyers and thumbnails.** Design a simple graphic to a brief.
11. **Google Business Profile setup.** Help a local business create or tidy its listing.
12. **Website or app checks.** Review a site on mobile and report layout, speed or broken-link problems.

## How to move up

Each approved task is proof you can do the work. Keep your best results, ask for feedback, and practise the next skill up the list. People who send clean, on-time work consistently are the ones who get offered the better-paid tasks. Learning a skill properly, for example through a short course, can also move you from the beginner list to the skilled list faster.`,
    faqs: [
      ["Which micro job is best for a complete beginner?", "Status shares and business listing checks are easy to learn. App testing is a good next step because it teaches you to follow steps and report clearly."],
      ["Can students do micro jobs?", "Yes. Many students do them around lectures. Pick tasks with flexible deadlines."],
    ],
    next: "Browse every role in our [side hustles directory](/side-hustles), then **[sign up as a talent at /talent](/talent)** and tell us which skill level you are at.",
  },
  {
    slug: "earn-money-online-nigeria-doing-tasks",
    title: "How to Earn Money Online in Nigeria by Doing Tasks",
    seoTitle: "Earn Money Online in Nigeria Doing Tasks | Tech Faculty NG",
    description: "A step-by-step plan to earn money online in Nigeria by doing tasks: choosing work, setting up your phone, submitting proof and getting paid.",
    tags: ["earn money online in Nigeria by doing tasks", "earn money online Nigeria", "make money online Nigeria", "online tasks that pay"],
    short: "to earn money online in Nigeria by doing tasks, join a platform that never charges you to start, pick one task type that fits your phone, follow each brief exactly, submit clear proof, and track what is approved and paid. Steady, careful work earns more over time than rushing many tasks.",
    body: `## Step 1: Set up the basics

You need a smartphone, a WhatsApp number you check daily, an email address and a bank account in your own name for payment. Turn on enough storage for screenshots. Keep a little data budget each week for tasks.

## Step 2: Choose one type of task

Do not try everything at once. Pick one area: social promotion, app testing, data checks, writing or local field work. Read two or three briefs in that area before you start, so you know what reviewers look for.

## Step 3: Follow the brief exactly

Most rejected work fails for simple reasons: a missed step, a wrong file, a late submission or missing proof. Read the brief twice, make a checklist from it, and tick each item before you submit.

## Step 4: Submit clean proof

Name your files clearly, include screenshots where asked, and add a one-line note of what you did. If something did not work, say so honestly. Reviewers trust people who report problems.

## Step 5: Track approvals and pay

Write down each task, the date you submitted, whether it was approved and when it was paid. This helps you see which tasks are worth your time and gives you a record if anything is unclear.

## Step 6: Grow your skill

After a few weeks, look at which tasks you did best and enjoyed most. Practise that skill so you can take on bigger tasks. Skilled tasks pay more per task than quick social tasks.

## Habits that help

- Check messages at fixed times each day so you do not miss briefs.
- Never share your banking PIN, password or one-time code with anyone, including a task platform.
- Be wary of any group that promises a fixed daily income for little work.`,
    faqs: [
      ["How long before I get my first payment?", "That depends on the platform. At Tech Faculty, your first paid task is paid within 48 hours of approval, then pay comes every Friday."],
      ["Is this a replacement for a full-time job?", "For most people it is extra income at first. Some grow into regular contract work as their skills and track record improve."],
    ],
    next: "Read about the kinds of work in our [side hustles directory](/side-hustles), then **[sign up as a talent at /talent](/talent)** and start with a free entry task today.",
  },
  {
    slug: "legit-task-apps-in-nigeria-checklist",
    title: "Legit Task Apps in Nigeria: A Checklist Before You Join",
    seoTitle: "Legit Task Apps in Nigeria: Checklist | Tech Faculty NG",
    description: "How to tell whether a task app in Nigeria is legit before you join: ten checks on fees, real work, payment proof, support and data safety.",
    tags: ["legit task apps in Nigeria", "legit task websites Nigeria", "task apps that pay in Nigeria", "real task apps Nigeria"],
    short: "a legit task app in Nigeria has real businesses paying for real work, tells you clearly how tasks are reviewed and when you are paid, has a reachable support team, and does not make you pay to join, unlock tasks or withdraw. Run the ten checks below before you sign up anywhere.",
    body: `## Ten checks before you join a task app

1. **Who pays for the tasks?** A legit app has businesses or clients paying for work they need. If the only money coming in is from members joining, be careful.
2. **Is the work real?** You should be able to say what each task produces: a test report, a shared advert, a cleaned list. Tasks like "click to earn" with no clear output are a warning sign.
3. **Are there fees?** Look for joining fees, "activation", paid upgrades or withdrawal fees. Some platforms charge them; you decide whether that is acceptable, but know before you start.
4. **Is payment timing written down?** A clear rule such as "paid every Friday" or "paid within 48 hours of approval" is better than vague promises.
5. **How is work reviewed?** Find out what approval means and whether you can correct rejected work.
6. **Can you reach a person?** Check for a website, a support channel and named contacts. Send a question and see if you get a sensible answer.
7. **What do current members say?** Look at reviews in several places, not only the app's own page or referral posts.
8. **Does it promise fixed daily income?** Real task income goes up and down with the work available. Fixed big returns for little effort are a red flag.
9. **What data does it ask for?** Your name, phone and bank details for payment are normal. Your banking PIN, passwords or one-time codes never are.
10. **Can you leave easily?** You should be able to stop at any time and withdraw what you have earned.

## How Tech Faculty measures up

We publish our rules so you can check them: no fee to join, to get tasks or to withdraw; a free entry task first; your first paid task paid within 48 hours of approval and then every Friday; and a public [talent board](/talent/leaderboard) showing what talents are being paid. Pay depends on the tasks available and approved work, and we say so plainly.`,
    faqs: [
      ["Are task apps that charge a fee always scams?", "Not always, but a fee to join or withdraw means you take a risk before earning. Compare it with platforms that charge nothing."],
      ["What should I do if a task app stops paying?", "Stop doing new tasks there, keep your records and screenshots, and do not send more money to 'unlock' a withdrawal."],
    ],
    next: "Compare us using the checklist above, look through our [side hustles](/side-hustles), then **[sign up as a talent at /talent](/talent)** for free.",
  },
];

const microTaskPosts: BlogPost[] = guides.map(trustGuideToPost);

export default microTaskPosts;
