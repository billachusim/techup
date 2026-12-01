import type { BlogPost } from "@/types/blog";

/**
 * Second batch of service guides (Bill, 1 Dec 2026): 14 posts for Nigerian small businesses
 * and solo founders, each linking to its service page. Prices quoted here must match
 * businessPrice() in src/data/services.ts.
 */
const WA = (text: string) => `https://wa.me/2348068597140?text=${encodeURIComponent(text)}`;

const serviceGuidePosts2: BlogPost[] = [
  {
    slug: "seo-audit-small-business-nigeria",
    title: "SEO Audit for Small Businesses in Nigeria: What It Checks and Why You Need One (2026)",
    seoTitle: "SEO Audit for Small Business in Nigeria | Tech Faculty NG",
    description: "What an SEO audit checks on a Nigerian small business website, the problems it usually finds, how to fix them and what it costs to have one done.",
    content: `# SEO Audit for Small Businesses in Nigeria: What It Checks and Why You Need One (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** an SEO audit is a health check that shows why Google is or is not sending people to your website. It looks at whether Google can find and read your pages, how fast they load on a phone, whether your titles match what customers type, and which keywords you could realistically win. You then fix the problems in order of impact. We run one with a keyword plan from **₦15,000 per website**, in about 3 working days.

## Why small businesses need it

Many Nigerian businesses pay for a website, share the link on WhatsApp once, and never get a single visitor from Google. Usually the site is not broken; it simply never tells Google what it is about. A pharmacy in Enugu with a homepage titled "Home" will not show up for "pharmacy near Independence Layout". An audit finds these gaps.

## What a good audit checks

1. **Indexing:** are your pages actually in Google? Search \`site:yourdomain.com\` to see.
2. **Page titles and descriptions:** each page should say what you sell and where, in plain words.
3. **Mobile speed:** most of your customers browse on phones and mobile data. Heavy images and sliders slow everything down.
4. **Broken links and errors:** pages that return errors waste visitors and confuse Google.
5. **Headings and content:** one clear main heading per page and enough useful text to answer the customer's question.
6. **Local signals:** your address, phone and Google Business Profile should match everywhere.
7. **Keyword opportunities:** the searches people really make for your products, and which ones are within reach.

## What usually comes up

- Every page has the same title.
- Product pages with a photo and a price but no words.
- A blog with three posts from 2022.
- No link between the website and the Google Business Profile.
- Images several megabytes in size.

None of these needs a new website. Most are fixed in a few days.

## What to do after the audit

Fix the top issues first: titles, speed and missing pages for your main products. Then add one helpful article or service page a month for the keywords on your plan. Our **[on-page SEO fixes](/services/seo-on-page-fixes)** handle the technical work, and **[SEO blog articles](/services/seo-blog-articles)** cover the writing.

## A Nigerian example

Picture a catering business in Lekki with a good website but no enquiries from Google. The audit shows every page is titled "Welcome", the menu is a single image with no text, and the site takes a long time to load on mobile data. The fix list is short: rename each page with the service and area ("Small chops and party catering in Lekki"), turn the menu image into real text with prices, compress the photos, and link the site to the Google Business Profile. None of this costs a redesign, and each step is something the owner can check afterwards.

## Frequently asked questions

### How long before I see results?
SEO is slow. Some fixes show within weeks; competitive keywords take months. Nobody can honestly promise a position on Google.

### Do I need an audit if my site is new?
Yes, ideally before launch, so you start with the basics right.

### Can you audit a site built on WordPress, Wix or Shopify?
Yes. The checks are the same whatever the platform.

## Next step

Order an **[SEO Audit & Keyword Plan](/services/seo-audit)** or [send us your website link on WhatsApp](${WA("Hello Tech Faculty, I want an SEO audit for my website.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "SEO audit Nigeria", "website SEO small business", "rank on Google Nigeria", "keyword research Nigeria"],
    readTime: 5,
  },
  {
    slug: "business-email-with-your-domain-nigeria",
    title: "How to Get a Business Email With Your Own Domain in Nigeria (Google Workspace Guide)",
    seoTitle: "Business Email With Your Domain Nigeria | Tech Faculty NG",
    description: "Why a Gmail address costs you trust, how to set up name@yourbusiness.com with Google Workspace, the DNS records you need and how to avoid spam.",
    content: `# How to Get a Business Email With Your Own Domain in Nigeria (Google Workspace Guide)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** buy a domain (for example yourbusiness.com or yourbusiness.com.ng), sign up for an email service such as Google Workspace, prove you own the domain, then add the MX, SPF, DKIM and DMARC records it gives you at your domain provider. After that you send and receive as name@yourbusiness.com from the familiar Gmail app. We do the full set-up from **₦7,500 per domain**, usually in 1 working day.

## Why it matters

When a supplier, bank or big client receives a quote from "bestfashion2019@gmail.com", it looks like a side hustle. The same quote from "orders@bestfashion.ng" looks like a company. A domain email also stays with the business when a staff member leaves.

## What you need

- **A domain name** you control. Register it in the business's name, with a login the owner keeps.
- **An email plan.** Google Workspace is popular because staff already know Gmail. Check Google's current price for your country before you pay; it is billed per user.
- **Access to your domain's DNS settings** (the control panel at your domain registrar or web host).

## Step by step

1. **Sign up** for Google Workspace with your domain.
2. **Verify ownership** by adding the TXT record Google gives you.
3. **Add MX records** so mail for your domain goes to Google.
4. **Add SPF** so receiving servers know Google is allowed to send for you.
5. **Turn on DKIM** in the Workspace admin console and add its record.
6. **Add a DMARC record**, starting with a gentle policy, so you can see who is sending as you.
7. **Create users** (bill@, sales@) and aliases (info@ pointing to a real person).
8. **Set up phones:** add the account in the Gmail app on each staff phone.

## Common mistakes

- **Skipping SPF and DKIM:** your emails land in spam or get rejected.
- **Domain registered to the web designer:** if you fall out, you lose your email. Always own the domain.
- **Two email services fighting:** old cPanel mail and Google both set up, with MX records pointing to both.
- **Shared passwords:** give each person their own account and turn on 2-step verification.

## Related services

Once mail is working, lock it down with **[Business Email Security](/services/business-email-security)** and, if you still need a site on the same domain, see **[Business Website Build](/services/business-website-build)**.

## A Nigerian example

Take a logistics start-up in Abuja quoting for a corporate contract. The founder sets up ada@ and dispatch@ on the company domain, adds SPF, DKIM and DMARC, and puts the new address on invoices, the website and the WhatsApp Business profile. Replies to the client now come from the company, not a personal inbox, and when a dispatcher leaves, the owner simply resets that account instead of losing months of customer emails. It is a small change that makes the business look and work like a company.

## Frequently asked questions

### Can I keep my Gmail too?
Yes. You can keep your personal Gmail and add the business account on the same phone.

### What if I already have a domain from my web host?
That works. We connect the email to the domain you already have.

### Will my old emails move across?
They can be imported, but tell us before set-up so we plan it.

## Next step

Order **[Domain Email Setup](/services/domain-email-setup)** or [send your domain name on WhatsApp](${WA("Hello Tech Faculty, I want a business email with my domain.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "business email Nigeria", "Google Workspace setup Nigeria", "email with my domain", "professional email address"],
    readTime: 5,
  },
  {
    slug: "social-media-management-cost-nigeria",
    title: "How Much Does Social Media Management Cost in Nigeria? (2026 Guide for Small Businesses)",
    seoTitle: "Social Media Management Cost in Nigeria | Tech Faculty NG",
    description: "What social media management for a Nigerian small business includes, what drives the cost, how to judge value and how to start for a week before you commit.",
    content: `# How Much Does Social Media Management Cost in Nigeria? (2026 Guide for Small Businesses)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** the price depends on how many platforms, how many posts a week, whether you need new photos or videos, and whether the manager also replies to DMs. Freelancers, agencies and pay-per-task services all charge differently, so compare what is included, not just the number. Our weekly management starts from **₦15,000 per week per platform**, with no long contract, so you can test one week first.

## What social media management usually includes

- **A content plan** for the week or month.
- **Designing and writing posts**: captions, graphics, short videos.
- **Scheduling and posting** at the times your audience is online.
- **Replying** to comments and, if agreed, DMs.
- **A short report**: what was posted and what got the most reactions or messages.

## What makes the price go up or down

1. **Number of platforms.** Instagram plus Facebook plus TikTok is three jobs, not one.
2. **Posts per week.** Three good posts beat seven rushed ones.
3. **Content source.** If you send photos of your products, it costs less than if someone must shoot them.
4. **Video.** Reels and TikToks take more time than a static flyer.
5. **Community work.** Replying to customers all day is a separate role.
6. **Paid ads.** Running ads is extra work, and the ad spend is always separate.

## How to judge whether it is working

Likes are nice, but for a small business the real questions are: did more people message you on WhatsApp, ask for prices, or visit the shop? Ask for a weekly note of enquiries that came from social media. A boutique in Lekki, for example, might track how many DMs ask "how much?" after each post.

## How to get the best value

- **Send real material:** product photos, prices, customer feedback (with permission).
- **Agree one goal:** more DMs, more store visits, or more followers in your area.
- **Approve fast:** a manager waiting three days for approval cannot post on time.
- **Start small:** one platform, one week, then grow.

## Related services

Need posts but will post yourself? Try a **[Social Media Content Pack](/services/social-media-content-pack)**. Want sales quickly? Add **[Facebook & Instagram Ads](/services/facebook-instagram-ads)**.

## A Nigerian example

A small bakery in Ibadan might start with one platform, Instagram, and three posts a week: one product photo with price, one short video of baking, and one customer review shared with permission. The owner sends photos every Monday, approves posts the same day and notes how many WhatsApp chats say "I saw you on Instagram". After a few weeks the owner can see which post types bring orders and decide whether to add Facebook or TikTok, rather than guessing. That is the kind of simple, honest setup that makes a weekly fee worth paying.

## Frequently asked questions

### Do I have to sign a monthly contract?
No. Our management is weekly and you can stop when you like.

### Will you guarantee followers or sales?
No honest manager can. We focus on consistent, good posts and tell you what is working.

### Can you manage TikTok too?
Yes, as its own platform.

## Next step

Start with **[Social Media Management](/services/social-media-management)** or [message us your page link on WhatsApp](${WA("Hello Tech Faculty, I want someone to manage my social media.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "social media management cost Nigeria", "social media manager Nigeria", "Instagram management Lagos", "small business marketing"],
    readTime: 5,
  },
  {
    slug: "whatsapp-business-catalogue-setup-guide",
    title: "How to Set Up a WhatsApp Business Catalogue That Sells (Nigeria 2026 Guide)",
    seoTitle: "WhatsApp Business Catalogue Setup Guide | Tech Faculty NG",
    description: "How to set up a WhatsApp Business catalogue, quick replies, labels and broadcast lists so Nigerian customers can see your products and order fast.",
    content: `# How to Set Up a WhatsApp Business Catalogue That Sells (Nigeria 2026 Guide)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** install the free WhatsApp Business app, complete your business profile, add each product to the Catalogue with a clear photo, name, price and short description, group them into collections, then set up quick replies, labels and a broadcast list. Customers can then browse and ask about a product without you sending twenty photos. We set the whole thing up from **₦15,000 per business**, in about 2 working days.

## Why a catalogue helps

Most Nigerian small businesses already sell on WhatsApp. The problem is time: answering "what do you have?" and "how much?" again and again, and resending pictures that fill the customer's phone. A catalogue answers those questions once.

## Step by step

1. **Switch to WhatsApp Business.** It is free and can keep your existing number and chats. Back up first.
2. **Business profile:** name, category, short description, address or service area, opening hours, email and website.
3. **Catalogue:** for each product add a clean photo on a plain background, a name customers recognise, the price in naira and one or two lines on size, colour or what is included.
4. **Collections:** group items, for example "Men's shoes", "Women's bags", "Promo".
5. **Quick replies:** save answers to common questions, like delivery fees and payment details, under shortcuts such as /delivery.
6. **Greeting and away messages:** a short welcome and an after-hours reply with your opening time.
7. **Labels:** tag chats as New order, Paid, Delivered, so nothing slips.
8. **Broadcast list:** customers who saved your number receive your updates. Only add people who agreed to hear from you.

## Tips that make it sell

- **Prices visible.** Hidden prices create endless back-and-forth.
- **Good photos.** One sharp photo beats five blurry ones. See our guide to **[product photography](/services/product-photography)**.
- **Keep it current.** Remove sold-out items the same day.
- **Share the catalogue link** on Instagram, flyers and your Google profile.

## Common mistakes

- Using a personal number that also handles family chats.
- Broadcasting to people who never saved your number; they cannot receive it, and spam reports can restrict your account.
- Products with names like "IMG_2041".

## Related services

Pair the catalogue with **[WhatsApp status videos](/services/whatsapp-status-videos)** to keep customers interested, or an **[AI WhatsApp agent](/services/whatsapp-ai-agent)** for after-hours questions.

## A Nigerian example

Consider a fabric seller in Balogun Market who answers the same questions all day. With a catalogue, each fabric gets a photo, a name like "Ankara, 6 yards, blue print", the price and one line on quality. Quick replies cover delivery to the mainland and island and the account details for transfer. Labels show which chats have paid and which still need delivery. Customers now tap the catalogue, choose, and send a message about the exact item, and the seller spends less time typing and more time packing orders.

## Frequently asked questions

### Can customers pay inside WhatsApp in Nigeria?
Treat the catalogue as a menu and collect payment by transfer or payment link as you do now.

### How many products can I add?
Plenty for most small shops. We start with your best sellers.

### Will I lose my chats if I switch?
Not if you back up first and keep the same number. We guide you through it.

## Next step

Order **[WhatsApp Business Catalogue & Broadcast Setup](/services/whatsapp-business-catalogue-setup)** or [tell us what you sell on WhatsApp](${WA("Hello Tech Faculty, I want my WhatsApp Business catalogue set up.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "WhatsApp Business catalogue", "WhatsApp Business setup Nigeria", "sell on WhatsApp", "WhatsApp broadcast list"],
    readTime: 5,
  },
  {
    slug: "recover-hacked-instagram-facebook-account-nigeria",
    title: "Instagram or Facebook Account Hacked? How to Recover It and Lock It Down (Nigeria 2026)",
    seoTitle: "Hacked Instagram or Facebook? Recover It | Tech Faculty NG",
    description: "What to do when your business Instagram or Facebook is hacked, how to use the official recovery routes, and how to lock the account down afterwards.",
    content: `# Instagram or Facebook Account Hacked? How to Recover It and Lock It Down (Nigeria 2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** act fast. Check your email for a message from Instagram or Facebook about a changed email or password and use its "secure my account" link, then use the official recovery pages (instagram.com/hacked or facebook.com/hacked). Warn customers that your page is compromised and that you will never ask for payment from a new number. Once you are back in, turn on two-factor authentication with an authenticator app, remove unknown devices and admins, and change your email password. Our **Social Media Account Security Lock-Down** costs from **₦7,500 per account** and takes about 1 working day. We cannot bypass Meta's own recovery process, and nobody honestly can.

## The first hour

1. **Search your email** (including spam) for messages from Meta about changes. They often include a link to undo the change.
2. **Secure your email first.** If the hacker is inside your email, they can reset everything again.
3. **Use the official recovery page.** Follow the steps; you may be asked for a video selfie or a code.
4. **Tell your customers** through WhatsApp status, another page or your staff: "Our Instagram was hacked. Do not pay anyone who messages from it."
5. **Do not pay "recovery hackers"** who comment or DM offering help. They are almost always scammers.

## Common ways Nigerian businesses get hacked

- **Fake "copyright violation" or "blue tick" messages** linking to a lookalike login page.
- **"Vote for me" or "help me with a code" messages** from a friend's hacked account asking you to send a code you just received.
- **Reused passwords** that leaked from another site.
- **Old staff or agencies** who still have admin access.

## How to lock it down

- **Two-factor authentication with an authenticator app**, not only SMS.
- **Save the backup codes** somewhere offline.
- **Check login activity** and remove sessions you do not recognise.
- **Review admins** on Facebook Pages and Meta Business Suite; remove anyone who no longer works with you.
- **Use a unique, strong password**, kept in a password manager.
- **Secure the email account** linked to the page with its own 2-step verification.

## Related services

Train your team to spot fake messages with **[Phishing Awareness Training](/services/phishing-awareness-training)**, and roll out a **[password manager](/services/password-manager-rollout)** for shared logins.

## A Nigerian example

A typical case: a fashion brand in Port Harcourt gets a DM saying its page will be removed for copyright violation, with a link to "appeal". The owner logs in on the fake page, and within minutes the email and password are changed and the hacker starts messaging followers to pay for discounted orders. Recovery begins from the Meta email and official recovery page, while staff post a warning on WhatsApp status. Once back in, the brand turns on authenticator-app two-factor, removes an old agency admin and gives every staff member their own access.

## Frequently asked questions

### Can you guarantee you will get my account back?
No. Recovery depends on Meta's process. We guide you through it and secure everything once you are in.

### My account was deleted. Is it too late?
Sometimes accounts can still be restored for a short period. Start the official process immediately.

### Should I just open a new page?
Only after you have tried recovery, and warn followers of the old page.

## Next step

Order **[Social Media Account Security Lock-Down](/services/social-account-security)** or [tell us what happened on WhatsApp](${WA("Hello Tech Faculty, my social media account was hacked and I need help securing it.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "Instagram hacked Nigeria", "recover hacked Facebook account", "social media security", "two-factor authentication"],
    readTime: 5,
  },
  {
    slug: "website-hacked-security-scan-nigeria",
    title: "Website Hacked or Marked Unsafe? What a Security Scan Finds and What to Do (Nigeria 2026)",
    seoTitle: "Website Hacked or Unsafe? Security Scan | Tech Faculty NG",
    description: "Signs your business website has been hacked, what to do first, what a website security scan checks and how Nigerian small businesses can keep a site safe.",
    content: `# Website Hacked or Marked Unsafe? What a Security Scan Finds and What to Do (Nigeria 2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** if your site redirects to strange pages, shows spam links, or browsers warn visitors that it is unsafe, treat it as hacked. Change your hosting and admin passwords, take a backup, and get a security scan that checks for malware, outdated plugins, weak settings and missing security headers. Then fix what it finds and keep the site updated. Our **Website Security Scan** costs from **₦15,000 per website** and takes about 2 working days.

## Signs something is wrong

- Visitors from Google land on gambling, pharmacy or adult pages.
- Your site shows a red "Dangerous site" warning.
- Unknown admin users appear in WordPress.
- Your host suspends the account or emails about malware.
- Google search shows your pages with Japanese or random spam titles.
- Your contact form sends hundreds of junk emails.

## What to do first

1. **Do not panic-delete everything.** You may need the files to see how they got in.
2. **Change passwords:** hosting, website admin, database and FTP.
3. **Take a backup** of the current state, then check whether you have an older clean backup.
4. **Tell your host.** Many have tools and can confirm the problem.
5. **Get a proper scan** before you restore, so the same hole is closed.

## What a security scan checks

- **Malware and injected code** in pages and files.
- **Outdated software:** WordPress core, themes and plugins with known problems.
- **Weak login settings:** default admin usernames, no login limits.
- **HTTPS and security headers** so browsers protect your visitors.
- **Exposed files** such as old backups left on the server.
- **Blacklist status** with common browser safety lists.

You get a plain report: what is wrong, how serious it is, and what to fix first.

## Keeping it safe afterwards

- Update WordPress and plugins regularly, or let us do it with **[WordPress Updates & Maintenance](/services/wordpress-updates)**.
- Delete plugins and themes you do not use.
- Use strong, unique passwords and two-factor login for admins.
- Keep automatic off-site backups; see **[Data Backup Setup](/services/data-backup-setup)**.

## Related services

Need a deeper test of your app or system? See **[Penetration Testing](/services/penetration-testing)**.

## A Nigerian example

Imagine a private school in Enugu whose parents complain that the website opens a betting page. The scan finds an outdated plugin, an unused admin account called "admin" and injected code in one theme file. The report puts the plugin and the bad code at the top, then weak logins, then missing security headers. After cleanup, the school deletes unused plugins, turns on two-factor login for staff, schedules updates and sets automatic backups, so a repeat problem can be rolled back quickly instead of discovered by parents.

## Frequently asked questions

### Is a scan the same as fixing the hack?
No. The scan tells you exactly what is wrong. Clean-up and fixes are separate work, which we can quote after the report.

### My site is on Wix or Shopify. Do I still need this?
Those platforms handle much of the server security, but your logins, apps and settings still matter.

### How often should I scan?
After any incident, after big changes, and on a regular schedule you can keep.

## Next step

Order a **[Website Security Scan](/services/website-security-scan)** or [send us your website link on WhatsApp](${WA("Hello Tech Faculty, I think my website is hacked. I want a security scan.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "website hacked Nigeria", "website security scan", "WordPress malware removal", "website security small business"],
    readTime: 5,
  },
  {
    slug: "google-ads-small-business-nigeria",
    title: "Google Ads for Small Businesses in Nigeria: How to Start Without Wasting Money (2026)",
    seoTitle: "Google Ads for Small Business in Nigeria | Tech Faculty NG",
    description: "How Nigerian small businesses can use Google Ads to reach people already searching: campaign types, keywords, budgets, conversion tracking and common mistakes.",
    content: `# Google Ads for Small Businesses in Nigeria: How to Start Without Wasting Money (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** Google Ads puts you in front of people who are already searching for what you sell, such as "solar installer Abuja" or "cake delivery Port Harcourt". Start with one search campaign for your best product, a small set of specific keywords, a location around where you serve, a daily budget you are comfortable losing while you learn, and call or WhatsApp tracking. We set up a campaign from **₦15,000 per campaign**, in about 3 working days; your ad spend is paid to Google separately.

## When Google Ads makes sense

- People actively search for your service (repairs, schools, clinics, events, B2B supplies).
- You can answer calls and messages quickly.
- You have a website or landing page that explains the offer clearly.

If nobody searches for your product yet, social media ads are often a better first step.

## Setting up a first campaign

1. **One goal:** calls, WhatsApp chats or form enquiries.
2. **One product or service:** do not advertise the whole business at once.
3. **Keywords:** phrases buyers type, using phrase or exact match. Add negative keywords like "free", "job" or "training" if they do not fit.
4. **Location:** target the cities or radius you actually serve. Check the setting that targets people *in* your location, not just interested in it.
5. **Ads:** headlines with the service, the area and one reason to choose you. No promises you cannot keep.
6. **Landing page:** the page should match the ad. A **[landing page](/services/landing-page-build)** built for one offer usually converts better than a busy homepage.
7. **Tracking:** set up conversion tracking for calls, WhatsApp clicks or forms so you know what each enquiry costs.

## Budget and payment

Start small, watch daily for the first week, and pause keywords that spend without enquiries. Google bills your card; check which payment methods work for your account in Nigeria before launch.

## Common mistakes

- Broad keywords that show your ad for unrelated searches.
- Sending clicks to a homepage with no clear offer or phone number.
- No conversion tracking, so you cannot tell what works.
- Running ads and nobody answers the phone.

## Related services

Do the free groundwork first with a **[Google Business Profile](/services/google-business-profile-setup)**, and fix your site with an **[SEO audit](/services/seo-audit)** so ad visitors find a good page.

## A Nigerian example

Say an inverter and solar installer in Abuja wants more installation jobs. The first campaign targets phrases like "solar installation Abuja" and "inverter installer near me", adds negatives such as "training" and "jobs", and shows only to people in Abuja and nearby areas. The ad sends visitors to one page with a clear photo of recent work, a short price guide and a WhatsApp button. Each WhatsApp click is tracked, so after a week the owner can see which keywords bring enquiries and pause the ones that only spend money.

## Frequently asked questions

### Can you guarantee leads?
No. We set the campaign up properly and show you the numbers so you can decide.

### Is the ad budget included in your price?
No. You pay Google directly for clicks.

### Search ads or YouTube ads?
For most small businesses, search ads first.

## Next step

Order **[Google Ads Setup](/services/google-ads-setup)** or [tell us what you want to advertise](${WA("Hello Tech Faculty, I want to run Google Ads for my business.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "Google Ads Nigeria", "Google Ads for small business", "PPC advertising Nigeria", "online advertising Lagos"],
    readTime: 5,
  },
  {
    slug: "product-photography-cost-nigeria",
    title: "Product Photography Cost in Nigeria: What You Pay For and How to Get Photos That Sell (2026)",
    seoTitle: "Product Photography Cost in Nigeria | Tech Faculty NG",
    description: "What drives product photography cost in Nigeria, what a good shoot includes, how to prepare and how to get photos that sell on Instagram and WhatsApp.",
    content: `# Product Photography Cost in Nigeria: What You Pay For and How to Get Photos That Sell (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** the cost depends on the number of products, the style (plain background or styled lifestyle shots), how many angles you need, and how much editing goes in. Prices across photographers vary widely, so compare the number of final edited photos, not only the fee. Our product photography starts from **₦15,000 per 10 products**, delivered in about 3 working days.

## Why photos matter so much

Online, the photo is the product. A customer scrolling Instagram or a WhatsApp catalogue decides in a second whether your bag, cream or cake looks worth the price. Dark, blurry photos taken on a bed sheet make good products look cheap.

## What drives the price

1. **Number of products and angles.** Front only, or front, back, side and close-up?
2. **Style.** Plain white or colour background shots are quicker than styled scenes with props or models.
3. **Editing.** Cleaning dust, fixing colour, removing backgrounds and resizing for each platform.
4. **Location.** Shooting at your shop or warehouse versus sending products.
5. **Usage.** Marketplace listings, social posts and printed flyers may need different sizes.

## What a good product shoot includes

- Consistent lighting so the colour is true to life.
- A clean background that matches your brand.
- Several angles and one close-up of detail or texture.
- Photos sized for Instagram, WhatsApp catalogue and your website.
- Files you can use freely for your business.

## How to prepare

- **Clean the products**: no dust, fingerprints or price stickers.
- **Choose your best sellers first**; you do not need everything shot at once.
- **Bring all variants** (colours, sizes) that you want shown.
- **Share examples** of photos you like from other brands.

## If you want to shoot yourself

Use daylight from a window, a plain white board behind the product, the back camera of your phone and a steady surface. Then send the photos for **[product photo editing](/services/product-photo-editing)** to clean them up.

## Related services

Use the photos in a **[WhatsApp Business catalogue](/services/whatsapp-business-catalogue-setup)** and in **[flyers and social graphics](/services/flyer-graphic-design)**.

## A Nigerian example

A skincare brand in Lagos with fifteen products might start with its ten best sellers. Each product gets a front shot on a soft colour background, a back shot showing ingredients, and one close-up of the texture. The same photos are cropped square for Instagram, sized for the WhatsApp catalogue and saved in a larger size for the website. When new stock arrives, the brand books only the new items. Over time the shop looks consistent, and customers can see exactly what they are buying, which cuts down on questions before purchase.

## Frequently asked questions

### Do I own the photos?
Yes, for use in your business.

### Can you shoot food or cosmetics?
Yes. Tell us the products and we plan the setup.

### How fast can I get them?
About 3 working days after the shoot for a batch.

## Next step

Order **[Product Photography](/services/product-photography)** or [tell us what you sell](${WA("Hello Tech Faculty, I need product photos for my business.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "product photography Nigeria", "product photographer Lagos", "ecommerce product photos", "Instagram product photos"],
    readTime: 5,
  },
  {
    slug: "bookkeeping-small-business-nigeria",
    title: "Bookkeeping for Small Businesses in Nigeria: A Simple System That Works (2026)",
    seoTitle: "Bookkeeping for Small Business Nigeria | Tech Faculty NG",
    description: "A simple bookkeeping system for Nigerian small businesses: what to record, how to separate money, monthly habits and when to hand the entries to someone else.",
    content: `# Bookkeeping for Small Businesses in Nigeria: A Simple System That Works (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** bookkeeping means recording every sale and every expense in one place, with the date, amount, what it was for and how it was paid, then checking it against your bank statement each month. Keep business and personal money in separate accounts, keep receipts, and review profit monthly. If you do not have time, we enter your transactions from **₦7,500 per 50 transactions**, in about 2 working days. For tax filing and formal accounts, speak to a qualified accountant.

## Why it matters

Many small businesses in Nigeria are busy but cannot say whether they made a profit last month. Money from the shop pays school fees, transfers come in from different numbers, and receipts sit in a drawer. Without records you cannot price properly, apply for a loan, or know which products actually make money.

## The simple system

1. **Open a separate business account** and run all business money through it.
2. **Pick one record:** a spreadsheet or bookkeeping app. Columns: date, description, category, money in, money out, payment method, receipt reference.
3. **Use clear categories:** sales, stock purchases, rent, salaries and wages, transport, data and airtime, marketing, utilities, bank charges.
4. **Record weekly**, not once a year. Ten minutes every Friday is enough for a small shop.
5. **Keep receipts:** snap a photo and name it with the date and amount.
6. **Reconcile monthly:** match your records to the bank statement and find the gaps.
7. **Review:** total sales minus total costs. Which items sell most? Which expenses keep growing?

## Common mistakes

- Paying personal bills from the business account without recording them as drawings.
- Recording sales but not small expenses like fuel and POS charges.
- Losing track of customers who owe you. Keep a separate list of debtors.
- Waiting until a bank or grant application asks for figures.

## When to get help

If you have dozens of transactions a week, or the bank statement and the notebook never agree, hand the data entry to someone. You stay in control of the money; they keep the record neat.

## Related services

Turn your records into a working system with **[Spreadsheet Automation](/services/spreadsheet-automation)**, or get a clear summary from a **[Data Analysis Report](/services/data-analysis-report)**.

## A Nigerian example

Picture a provisions shop in Aba that takes cash, transfers and POS payments. Every Friday the owner exports the POS report and bank statement, photographs receipts for stock bought at the market, and records them in the sheet under clear categories. At month end the totals are compared with the bank balance, and any difference is traced, often an unrecorded POS charge or a personal transfer. After three months the owner can see which items sell fastest, how much transport really costs, and has tidy records ready when a lender or accountant asks.

## Frequently asked questions

### Is bookkeeping the same as accounting?
No. Bookkeeping is recording transactions. Accounting and tax work build on those records and should be done by a qualified accountant.

### What do I send you?
Bank statements, POS reports and receipt photos for the period.

### Is my data kept private?
We only use it for your bookkeeping and do not share it.

## Next step

Order **[Bookkeeping Entries](/services/bookkeeping-entries)** or [ask us a question on WhatsApp](${WA("Hello Tech Faculty, I need help with bookkeeping for my business.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "bookkeeping Nigeria", "small business bookkeeping", "business records Nigeria", "bookkeeping services Lagos"],
    readTime: 5,
  },
  {
    slug: "professional-cv-linkedin-writing-nigeria",
    title: "Professional CV and LinkedIn Writing in Nigeria: How to Stand Out to Recruiters (2026)",
    seoTitle: "CV and LinkedIn Writing in Nigeria | Tech Faculty NG",
    description: "How to write a CV and LinkedIn profile recruiters actually read: structure, achievements, keywords, common mistakes and when to get it written for you.",
    content: `# Professional CV and LinkedIn Writing in Nigeria: How to Stand Out to Recruiters (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** a strong CV is short (usually one to two pages), tailored to the job, and shows results rather than duties. Your LinkedIn profile should tell the same story with a clear headline, a short "About" section and the keywords recruiters search for. We write both for you from **₦7,500 per CV**, in about 2 working days. No writer can guarantee a job, but a clear CV gets you read.

## What recruiters look for first

Recruiters often skim a CV in seconds. They want to see: what role you are going for, your most relevant experience, proof you did it well, and the skills that match the job description.

## CV structure that works

1. **Name and contact:** phone, professional email, LinkedIn link, city. No need for date of birth, state of origin or marital status unless the employer asks.
2. **Summary:** two or three lines: who you are and what you offer.
3. **Experience:** most recent first. For each role, three to five bullet points that start with an action and show a result.
4. **Skills:** the tools and skills named in the job advert that you truly have.
5. **Education and certifications:** including short courses that matter for the role.

## Turn duties into results

- Weak: "Responsible for social media."
- Strong: "Planned and posted weekly content for a Lagos fashion brand and handled customer DMs."

Use real numbers only when you have them. Never inflate.

## LinkedIn basics

- **Photo:** clear, friendly, plain background.
- **Headline:** the role you want plus your key skill, not just "Graduate".
- **About:** a short story of what you do and what you want next.
- **Experience:** match your CV.
- **Skills and recommendations:** ask former managers or clients for honest recommendations.

## Common mistakes

- One CV for every job.
- Long paragraphs nobody reads.
- Fancy templates that applicant tracking systems cannot read.
- Typos and an email like "sweetboy99@...".

## Related services

Already have a CV but need your profile to work harder? See **[LinkedIn Profile Optimisation](/services/linkedin-profile-optimisation)**. Hiring rather than job hunting? Try **[CV Screening](/services/cv-screening)**.

## A Nigerian example

Consider a graduate in Lagos applying for junior data analyst roles. The old CV lists "Responsible for reports" under a bank internship and has a two-paragraph objective. The rewritten version opens with a short summary, lists Excel, SQL and Power BI only because they were used, and turns the internship into bullets such as "Built a weekly branch report in Excel used by the operations team". The LinkedIn headline changes from "Graduate" to "Junior Data Analyst | Excel, SQL, Power BI", and the About section tells the same story in plain words.

## Frequently asked questions

### Can you write a CV for jobs abroad?
Yes. Tell us the country and role; formats differ slightly.

### What do I need to send?
Your current CV (if any), the job you are targeting and any certificates.

### Will you guarantee interviews?
No. We make your CV clear and relevant; the rest depends on the roles and your applications.

## Next step

Order **[CV & LinkedIn Writing](/services/cv-linkedin-writing)** or [send us your current CV on WhatsApp](${WA("Hello Tech Faculty, I want my CV and LinkedIn professionally written.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "CV writing Nigeria", "professional CV writer", "LinkedIn profile writing", "CV format Nigeria"],
    readTime: 5,
  },
  {
    slug: "landing-page-waitlist-page-new-product",
    title: "Landing Page or Waitlist Page for a New Product: How to Launch and Test Demand (2026)",
    seoTitle: "Landing Page or Waitlist for a Product | Tech Faculty NG",
    description: "How founders can use a one-page landing or waitlist page to test a new product: what to put on it, how to collect sign-ups and how to get first visitors.",
    content: `# Landing Page or Waitlist Page for a New Product: How to Launch and Test Demand (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** before you spend months building an app or importing stock, put up one focused page that explains the problem, your solution and one call to action (join the waitlist, pre-order or chat on WhatsApp). Send real people to it and count how many sign up. That tells you more than any survey. We build a landing page from **₦50,000 per page**, in about 3 to 5 working days.

## Landing page vs website

A website has many pages for many visitors. A landing page has **one job**: get one type of visitor to take one action. That focus is why it works for launches, ads and pre-orders.

## What to put on the page

1. **A headline that names the problem or result**, such as "Book a vetted mechanic in Ikeja without the stress".
2. **A short subheading** explaining how it works.
3. **One clear button**: Join the waitlist, Pre-order, or Chat on WhatsApp.
4. **Three key benefits**, in plain words.
5. **How it works** in three steps.
6. **Proof**, if you have any: early users, a short demo video, photos. Never invent reviews.
7. **FAQ** answering price, timing and location.
8. **A simple form**: name, email or WhatsApp number, and one question such as city.

## Making it work

- **Fast on mobile data.** Light images, no heavy sliders.
- **Track sign-ups** so you know which channel brought them.
- **Thank-you message** that says what happens next.
- **Consent:** tell people how you will contact them and keep their details private.

## Getting your first visitors

- Share it in WhatsApp groups and communities where your customers already are (with the admins' permission).
- Post a short video explaining the problem.
- Run a small ad test; see **[Facebook & Instagram Ads](/services/facebook-instagram-ads)**.
- Ask early sign-ups to share.

## Reading the results

If people visit but do not sign up, your message or offer needs work. If nobody visits, it is a traffic problem. If people sign up and ask "when?", you have a signal to build.

## Related services

Ready to build after the test? See **[MVP Prototype](/services/mvp-prototype)**, or a full **[Business Website Build](/services/business-website-build)**.

## A Nigerian example

Say a founder in Ibadan plans a meal-prep subscription for busy workers. Before buying equipment, she puts up a one-page site with a clear headline, three example weekly menus, an expected price range and a "Join the waitlist" form asking for name, WhatsApp number and area. She shares it in two office WhatsApp groups and runs a small ad test. The sign-ups show which areas have demand and which menus people mention. That evidence shapes the launch, instead of building first and hoping customers come.

## Frequently asked questions

### Do I need my own domain?
It helps trust. We can connect one you own.

### Can the form send sign-ups to WhatsApp or a spreadsheet?
Yes, we agree where sign-ups go during the brief.

### Can I edit the page later?
Yes, tell us how you want to manage changes.

## Next step

Order a **[Landing Page Build](/services/landing-page-build)** or [describe your product on WhatsApp](${WA("Hello Tech Faculty, I need a landing page or waitlist page for a new product.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "landing page Nigeria", "waitlist page", "product launch page", "test product demand"],
    readTime: 5,
  },
  {
    slug: "door-to-door-marketing-reps-guide-nigeria",
    title: "Door-to-Door Marketing Reps in Nigeria: How to Reach Shops and Offices Face to Face (2026)",
    seoTitle: "Door-to-Door Marketing Reps in Nigeria | Tech Faculty NG",
    description: "When door-to-door marketing works for Nigerian businesses, how to brief field reps, what a visit report should contain and how to follow up leads.",
    content: `# Door-to-Door Marketing Reps in Nigeria: How to Reach Shops and Offices Face to Face (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** door-to-door marketing means sending trained reps to visit shops, offices or homes in a chosen area to introduce your product, collect contacts and book follow-ups. It works best for products sold to businesses (POS, water, software, supplies) or to a specific neighbourhood. Our reps visit **20 businesses per batch from ₦15,000**, with a logged visit list, in about 3 to 5 working days per batch.

## When it works

- **B2B products:** pharmacies, supermarkets, schools, salons and offices that are hard to reach online.
- **Local launches:** a new restaurant, laundry or gym that needs the street to know it exists.
- **Markets and plazas** where traders prefer talking face to face.
- **Product feedback:** hearing real objections from real buyers.

It works less well for products nobody can explain in a minute.

## How to brief field reps

1. **One target type:** "pharmacies in Surulere", not "everyone".
2. **A 30-second pitch:** what it is, why it helps, what it costs or the offer.
3. **What to collect:** business name, contact person, phone, interest level, best time to follow up.
4. **Materials:** flyers, samples or a short demo on a phone.
5. **The ask:** a callback, a trial, a WhatsApp chat or an order.
6. **Rules:** be polite, take no for an answer, and never promise discounts you have not approved.

## What a good visit report looks like

For each visit: business name, area, contact, what was said, interest level and next step. You can then follow up the warm leads within a day or two, while they still remember the visit.

## Follow-up is where the sales happen

Most visits do not close on the spot. Call or WhatsApp the interested ones quickly, send the price list, and offer a simple trial. Put them into a **[Google Sheets CRM](/services/google-sheets-crm)** so nobody is forgotten.

## Related services

Spread awareness first with **[Flyer Distribution](/services/flyer-distribution)**, or follow up by phone with **[Sales Calls & Telemarketing](/services/sales-calls-telemarketing)**.

## A Nigerian example

Imagine a water treatment company launching a supply service for restaurants in Ikeja. A batch of reps visits 20 restaurants with a short pitch, a price sheet and a sample. Each visit is logged with the manager's name, phone, current supplier and interest level. The company calls the warm leads within two days, offers a trial delivery and records the outcome in a sheet. After one batch, the founder knows the common objections and which streets to visit next, which is useful even before sales roll in.

## Frequently asked questions

### Which cities do you cover?
Tell us the area and we confirm whether we have reps there.

### Do reps sell and collect money?
By default they introduce, collect contacts and book follow-ups. Payments go to your official account.

### Do you guarantee sales?
No. We guarantee the agreed visits, logged with real contacts.

## Next step

Order **[Door-to-Door Marketing Reps](/services/door-to-door-marketing)** or [tell us your area and product](${WA("Hello Tech Faculty, I want door-to-door marketing reps for my business.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "door to door marketing Nigeria", "field marketing reps", "field sales Lagos", "B2B marketing Nigeria"],
    readTime: 5,
  },
  {
    slug: "pitch-deck-design-nigerian-startups",
    title: "Pitch Deck Design for Nigerian Startups: Slides Investors and Partners Actually Read (2026)",
    seoTitle: "Pitch Deck Design for Nigerian Startups | Tech Faculty NG",
    description: "What a Nigerian startup pitch deck should contain, slide by slide, how to design it so investors and partners follow the story, and common mistakes to avoid.",
    content: `# Pitch Deck Design for Nigerian Startups: Slides Investors and Partners Actually Read (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** a good pitch deck is around 10 to 15 clean slides that tell one story: the problem, your solution, who pays, how you make money, proof of traction, the team and what you are asking for. Design matters because readers skim; one idea per slide, large text and real numbers win. We design decks from **₦15,000 per 10 slides**, in about 3 working days. We design what you give us; we do not invent figures.

## The slides most decks need

1. **Title:** name, one-line description, contact.
2. **Problem:** who has it and why it hurts, ideally with a real example from your market.
3. **Solution:** what you do, in one sentence and one picture.
4. **Product:** screenshots or photos.
5. **Market:** who your customers are. Use sources you can cite; never made-up totals.
6. **Business model:** who pays, how much and how often.
7. **Traction:** users, revenue, pilots, partners, whatever is real.
8. **Competition:** honest alternatives and why you are different.
9. **Go-to-market:** how you will reach customers.
10. **Team:** why you are the people to do this.
11. **Financials:** simple and clearly labelled as plan or actual.
12. **The ask:** amount, what it pays for, and what milestone it reaches.

## Design rules that help

- **One message per slide**, written as the slide title.
- **Large fonts** that read on a phone, because many decks are opened on WhatsApp.
- **Charts instead of tables** where possible.
- **Your brand colours** and logo, used consistently.
- **A PDF version** that stays small enough to send by email and WhatsApp.

## Common mistakes

- Thirty slides of text.
- Huge market figures without a source.
- No clear ask.
- Fonts that break when the file is opened on another computer.

## Two versions

Make a **send-ahead** deck that explains itself and a **presenting** deck with fewer words for when you speak.

## Related services

Need the story written as well? See **[Business Plan Writing](/services/business-plan-writing)** or **[Proposal & Grant Writing](/services/proposal-grant-writing)**. Want a brand first? Try **[Logo & Brand Kit Design](/services/logo-brand-kit-design)**.

## A Nigerian example

Picture an agritech start-up in Kaduna preparing for an accelerator application. Its old deck has 28 text-heavy slides. The redesign cuts it to 12: one slide on the problem with a farmer's story, one on the product with app screenshots, one on traction with the real number of farmers in its pilot, and one clear ask with what the money will fund. Market figures are kept only where the founders have a source. The send-ahead PDF stays light enough to share on WhatsApp, and a shorter version is used for live pitches.

## Frequently asked questions

### Can you redesign my existing deck?
Yes. Send it and we keep your content while improving the design.

### Which format will I get?
An editable file plus a PDF.

### Can you help with the content?
We tidy wording for clarity; the facts and numbers must come from you.

## Next step

Order **[Presentation & Pitch Deck Design](/services/presentation-design)** or [send your current deck on WhatsApp](${WA("Hello Tech Faculty, I need a pitch deck designed for my startup.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "pitch deck design Nigeria", "startup pitch deck", "investor presentation", "Nigerian startups"],
    readTime: 5,
  },
  {
    slug: "tiktok-account-management-business-nigeria",
    title: "TikTok Account Management for Businesses in Nigeria: How to Grow and Get Customers (2026)",
    seoTitle: "TikTok Account Management for Business | Tech Faculty NG",
    description: "How Nigerian businesses can use TikTok to reach new customers: what to post, how often, how to turn views into WhatsApp chats and what management includes.",
    content: `# TikTok Account Management for Businesses in Nigeria: How to Grow and Get Customers (2026)

*By Bill Achusim · Published Dec 1, 2026*

**Short answer:** TikTok rewards short, honest, frequent videos more than polished ads. Post several times a week, show your product in use, answer common questions on camera, join relevant trends, and put a clear way to order (WhatsApp link or website) in your bio. Account management handles the planning, editing, posting and replies for you. Ours starts from **₦15,000 per week**, with no long contract.

## Why TikTok works for small businesses

A new account can reach people who do not follow you yet, because TikTok shows videos to people likely to enjoy them. A tailor in Aba, a skincare seller in Ibadan or a food vendor in Yaba can get seen far beyond their street, if the videos are interesting.

## What to post

- **Behind the scenes:** packing orders, cooking, sewing, fixing.
- **Before and after:** hair, cleaning, phone repairs, interiors.
- **Answer questions:** "Do you deliver to Abuja?" "How long does it last?"
- **Product in use**, not just on a table.
- **Customer reactions**, with their permission.
- **Trends** that fit your brand, with your own twist.

## How often

Consistency matters more than perfection. A few good videos every week is a realistic start for most businesses.

## Turning views into customers

1. **Business account** with a clear bio: what you sell, where you deliver, and a WhatsApp or website link.
2. **A call to action** in captions: "Send 'price' on WhatsApp".
3. **Reply to comments**, sometimes with a video reply.
4. **Pin** your best videos: what you sell, prices and how to order.
5. **Track** how many WhatsApp chats mention TikTok.

## What account management includes

A weekly content plan, scripting ideas, editing your clips (or ours), captions and hashtags, posting at good times, replying to comments and a short weekly note on what worked.

## Common mistakes

- Reposting only flyers or Instagram graphics.
- Long intros before the point.
- Buying followers, which hurts reach and trust.
- Using music you are not allowed to use for business posts.

## Related services

Need more videos? See **[Short-Form Video Editing](/services/short-form-video-editing)** or **[UGC Video Ads](/services/ugc-video-ads)**. Managing other platforms too? See **[Social Media Management](/services/social-media-management)**.

## A Nigerian example

Consider a sneaker cleaning service in Yaba. Each week the plan covers a before-and-after video, a short answer to "how long does it take?", a packing-for-delivery clip and one trend with the brand's own twist. The bio says what the business does, the areas it covers and links to WhatsApp. Captions end with "Send 'clean' on WhatsApp". Comments get quick replies, sometimes as new videos. At the end of each week, the note shows which videos brought chats, and the next week's plan leans into those.

## Frequently asked questions

### Do I need to appear on camera?
No, though faces often help. We can plan product-only or voice-over videos.

### Can you guarantee going viral?
No. Nobody can. We focus on steady posting and learning from each week.

### Who owns the account?
You do. Keep the login and add us with secure access.

## Next step

Order **[TikTok Account Growth](/services/tiktok-account-growth)** or [send us your TikTok handle on WhatsApp](${WA("Hello Tech Faculty, I want help managing my business TikTok account.")}).`,
    date: "2026-12-01",
    author: "Bill Achusim",
    tags: ["Startups & Business", "TikTok for business Nigeria", "TikTok account management", "TikTok marketing Nigeria", "grow TikTok account"],
    readTime: 5,
  },
];

export default serviceGuidePosts2;
