# Roadmap

## Five talent trust guides (2 Dec 2026)
- [x] Write five new posts (838–883 words) with accurate entry/pay rules, required links and signup endings; existing posts unchanged.
- [x] Validate lengths, metadata and unique slugs; all 504 tests pass. Regenerate llms/sitemap; all five preview pages return 200 with correct titles and width 360, and signup ending opens /talent.
- [x] Redeploy sitemap and mcp successfully; public MCP returns the new no-activation-fee guide and first-payment rule. Blog pages await app publication.

## Talent trust (2 Dec 2026)
- [x] Add first-payment reassurance, three synced phone-first entry tasks and no-fee lines on /talent, /side-hustles and the talent profile signup form; retain JoinSlackCard.
- [x] Reuse the public board read for all-time approved+paid earnings and distinct active talents; hide zero/unknown approvals rather than using a later payment timestamp. Test WhatsApp links, defaults, internal-note removal and Lagos approvals.
- [x] Regenerate llms; verify live /talent, / and /side-hustles at 360px and 1280px, plus signed-in profile at 360px. Live counters: ₦119,600 and 99 active talents; three correct WhatsApp links open in new tabs without sending. Metadata, prices and routes unchanged.

## Talent family boards and public pay language
- [x] Add the same filtered TalentBoard to all eight service-family pages and all eight existing side-hustle family role pages, using each family's strict union without duplicate payouts or claims.
- [x] Remove salary wording from all visitor-facing copy and metadata while preserving routes, URLs, internal field names and every pay figure; regenerate llms files from source.
- [x] Add family-union and public-language regression tests; 143 tests pass and all 16 family pages verified at 360px and 1280px with live matched totals, correct empty states and no overflow.

## Strict Talent board work matching
- [x] Explicitly map all 108 shared service/side-hustle slugs; match private task/category text with word boundaries, exclude contextual mentions and unsplittable mixed work, and keep claim counts work-specific.
- [x] Replace unrelated filtered lists with a labelled site-wide strip and first-talent invitation; 129 Talent tests pass, including GBP-versus-Writing and real caption/video mentions.
- [x] Live GBP has 0 matching payouts/claims; Writing has 11 underlying payouts, App testing 5. Full board remains 47 talents / 10 tasks, ₦70,000 cycle / ₦110,400 all-time. Verified at 360/375/1280px with reduced motion and preserved dimensions; full per-page count list delivered in Files.

## Talent board working-on-tasks line (30 Nov 2026 Lagos)
- [x] Full boards always read "N talents working on M tasks" from live distinct people and distinct active task ids.
- [x] Filtered boards add the page's own work name only when the line stays short, otherwise say site-wide on fallback; hide when either count is missing or zero.
- [x] Verify the live line on /talent, a service page and a side-hustle page at 360px: full board "47 talents working on 10 tasks", business "· site-wide", work-type boards with no active claims show no line; homepage strip still rotates; scrollWidth 360 everywhere.
- [ ] Publish so the corrected line goes live on techfaculty.ng.

## Group repeated Talent board tasks (30 Nov 2026 Lagos)
- [x] Replace list deduplication with per-person aggregation within existing date ranges; retain all tasks and exact sums, latest dates, counts and mixed-type summaries.
- [x] All 102 talent tests pass; full/filtered/strip variants verified at 360px, 375px and 1280px. Chibuike shows 2 tasks, Social post, ₦2,000, yesterday; full board groups 37 payouts into 24 entries. Totals remain ₦70,000 current cycle and ₦110,400 all-time; no page overflow.

## Talent board figure corrections (30 Nov 2026 Lagos)
- [x] Explain the old ₦88,200: approved plus paid rows dated 23–29 Nov, not paid-only.
- [x] Use outstanding approved pay for next Friday; fall back to paid-only Lagos-week total; expose all-time earnings and distinct talents for existing proof cards.
- [x] Deduplicate displayed payouts, label them Recent payouts and count only distinct claimed/submitted people in the last 14 days.
- [x] All 98 talent tests pass; live full/filtered/strip/proof cards checked at 360px, 375px and 1280px, including signed-in leaderboard. Current cycle ₦70,000 (4 Dec), all-time ₦110,400 across 25 talents, current-week paid ₦0, 47 active talents, 30 displayed rows with Chibuike duplicate removed.

## Mobile sideways-scroll fix (29 Nov 2026)
- [x] Reproduce the 375px gadget overflow (729px), contain table labels and add global scroll-wrapper/body safeguards.
- [x] Record the viewport-width and relative scroll-container rules in src/AGENTS.md.
- [x] Verify all requested pages plus every discovered gadget table/service/side-hustle page: 305 pages, 610 checks; scrollWidth equals 360px/375px respectively. Signed-in leaderboards and horizontal model-table scrolling verified; seven existing gadget tests pass.

## Founder’s final Talent board refinements (29 Nov 2026)
- [x] Display the stored Contractor tier as Contract talent, without changing stored levels or existing payout rules.
- [x] Keep the strip short: first name, real level plus talent when available, then earnings; omit the repeated Tech Faculty phrase.
- [x] Rename all public board wording to talents and show only real synced ladder levels.
- [x] Consolidate to one TalentBoard with full, filtered and strip variants and work-key filters.
- [x] Add full boards to public talent leaderboards and side-hustles index; use strips on homepage, business top and careers; keep outcomes as the only student placement. Personal /talent/earnings is not public-facing and stays unchanged.
- [x] Verify private identities never leave the server, test levels/filters and check every final placement. 36 tests pass; every variant checked at 360px/1280px, safe single RPC and cache reuse confirmed, strip rotation/reduced motion and signup placement verified.

## Shared Taskers activity variants (29 Nov 2026)
- [x] Consolidate the board and rotating line into one shared component with business, work-type and student variants.
- [x] Extend the same private-source read with 30-day unique-person/earnings aggregates and existing Finance task-claim counts (47 distinct people working now).
- [x] Place it on all requested business/service/side-hustle pages and outcomes only on the student side.
- [x] Test matching, fallback, privacy and active counts; verify all page types on phone and desktop, a single payout RPC with cached navigation reuse, and reduced-motion rotation. 31 tests pass; no metadata/price/checkout/discovery/notification changes.

## Live Taskers board (29 Nov 2026)
- [x] Add private-source, public-safe payout projection with Lagos dates, weekly total and 30-minute server cache.
- [x] Add the talent board above signup and a rotating homepage proof line.
- [x] Test privacy, mapping, eligibility, limits and dates; verify real rows and mobile/desktop displays (30 of 37 eligible rows; ₦88,200 this week). Existing homepage free-course currency hydration warning left unchanged, as prices are outside scope.

## Gadget online-price verification and seed catalogue (29 Nov 2026)
- [x] Add online-verification status, source links and refurbished condition to gadget price data.
- [x] Insert the 70 supplied Jumia rows exactly, then verify active row and per-category model counts.
- [x] Show verification, source and checked date on every gadget price surface; add the model-page explanation.
- [x] Add Verified and source URL controls to /admin/gadgets while preserving admin-only writes.
- [x] Include gadget models and verification status in generated AI discovery files and both public gadget tools.
- [x] Test verification rules, regenerate discovery files, inspect desktop/mobile flows and save the changes.

## Gadget operations and premium pages (29 Nov 2026)
- [x] Apply PR #256 gadget prices migration exactly; verify table, policies and grants.
- [x] Redeploy repository sitemap and mcp functions unchanged.
- [x] Polish gadget pages only: hero/search, category cards, tables, model summary and verified-buy/FAQ.
- [x] Verify both deployed functions return 200; check real empty catalogue/search at 360px, 801px and 1440px, and browser-only model fixtures for table scrolling/sticky headers and FAQ; MCP tests pass. No stored prices were added.

## Premium page batch 4 (29 Nov 2026)
- [x] Align the shared header, mobile menu, and footer without changing links or labels.
- [x] Apply the established premium public-page system to careers, role details, blog, locations, departments, hubs, events, products, store, outcomes, and team.
- [x] Add UI-only breadcrumbs where missing and data-driven related links to blog posts, services, and side hustles.
- [x] Check each targeted page for one H1 and logical H2s while preserving copy, metadata, structured data, routes, and behavior.
- [x] Verify targeted pages at 360px and desktop, run relevant checks, and save the changes.

## Premium page batch 3 (29 Nov 2026)
- [x] Signed-in talent and student pages: uniform mobile cards, 44px controls and bottom-bar-safe layouts
- [x] ServiceBriefForm: visual-only polish on service and bundle order forms
- [x] Speed: defer below-fold sections, dimension/lazy-load images, keep fonts non-blocking and remove unused imports
- [x] Verify 360px/tablet/desktop and signed-in welcome/dashboard flows; leave PR #245 security fix untouched

## Premium page batch 2 (29 Nov 2026)
- [x] Business: phone-first registration hero, benefits, bundles strip and FAQs; preserve registration/matching flows
- [x] Homepage: uniform spacing, card grids, chips and buttons without changing copy or section order
- [x] Talent: premium hero, equal cards and aligned actions without changing copy or links

## Slack community management (Nov 2026)
- [x] Post Aboutbot + Tech Faculty outreach reps priority update in #general
- [x] One-time follow-up tagging people who listed skills in #general with matching roles
- [x] Weekly Monday community update (open roles, free bootcamp, courses, careers, events) to #general — scheduled; needs publish
- [x] Auto-answer questions in Slack — dropped by Bill 2026-11-11; no dedicated Slack app needed. Code stays in the repo, unused; staff answer manually.

## Claude PRs
- [x] PR #101 "Work trial before selection" — merged; database change applied 2026-11-09

## Notes
- Do not post in the dedicated Aboutbot channel; posting about Aboutbot roles elsewhere is fine.
- [x] Add admin navigation to the WhatsApp inbox page (no way to leave it today)

- [x] Dashboard: past classes open with videos, handout and the student's own read-only submission
- [x] Class recordings: fix wrong/mixed videos per class (lessons repeated across classes, other months mixed in, topic videos in alphabetical order)

## Faculty IDs for students only (Nov 2026)
- [x] Approve = approved/listed only; no Faculty ID; vetted only via assessment/trial or student ID
- [x] Complete profile no longer mints an ID; students' existing ID linked + vetted
- [x] Remove the talent-page Faculty IDs (keep anyone who enrolled with theirs); keep all existing Vetted badges

## WhatsApp automation (Nov 2026)
- [x] Jobs & talent auto-answer (talent profile, careers, side hustles, Slack)
- [x] "Find work" and "Hire us" quick replies in the inbox
- [x] Ms. Claire AI replies for greetings and general questions (payments/complaints still to staff)
- [x] Submit job-seeker and business-services templates to Meta — waiting for Meta approval

## AI discovery (Nov 2026)
- [x] Named AI crawlers welcomed in robots.txt, general allow-all kept
- [x] llms.txt / llms-full.txt: 107 business services, 107 side hustles, jobs, hiring, products, AI tools
- [x] AI tools: business services, side hustles, open roles, jobs, job platforms, talent pool (deployed)
- [x] AI tools server made public (no sign-in, read-only tools only; Bill chose Public)
- [ ] Publish so the crawler rules, summary files and site wording go live

## AI-first wording (Nov 2026)
- [x] Rename visible "Free Bootcamp" copy to "Free AI Course" (keep links, blogs, Meta templates)
- [x] Build-in-public portfolio guide for students

