# Tech Faculty NG (techfaculty.ng)

This repository holds the web platform for Tech Faculty NG, a technology training institute in Nnewi, Anambra State, with partner centres across Nigeria. We started the site in October 2025 because our students kept asking the same things on WhatsApp: what courses we run, how much they cost, where the nearest centre is, and how to pay. The site now answers those questions and handles most of the work that used to happen by hand at the front desk.

## What the platform does

For students, it lists our courses with prices, lets people enrol for online, physical or hybrid classes, takes payment through Flutterwave, and gives each student a dashboard with class tasks and progress. Class content is generated and scheduled by edge functions, and certificates are issued and can be verified on a public page.

For talents, it shows paid remote tasks and a leaderboard, and matches people to work based on their skills.

For businesses, it has service pages and packages that a small business can order and pay for directly, plus a brief and quote flow for custom work.

There is also an admin area our staff use for sign-ups, certificates, class videos, earnings and activity.

## Tech stack

TypeScript and React 19 with TanStack Start and TanStack Router, Vite, Tailwind CSS and shadcn/ui components. Data lives in Supabase (PostgreSQL), with migrations in supabase/migrations and Drizzle for schema typing. Server-side work such as payments, webhooks, certificates, sitemap and AI class content runs as Supabase edge functions in supabase/functions. Tests use Vitest.

## Folder overview

src/routes and src/pages hold the pages, src/components the shared UI, src/lib the business logic, src/integrations the Supabase client, scripts the sitemap and SEO generators, and tests the unit tests.

---

# Setup guide

This guide explains how to run the Tech Faculty NG platform on a local machine for review or development.

## 1. Requirements
You need Node.js 20.19 or newer and npm. Bun is optional; the project includes a bun.lock, and the pre-build scripts call bunx, so installing Bun avoids warnings. For the backend you need access to a Supabase project, either our hosted one (by invitation) or your own for testing.

## 2. Install dependencies
From the project root, run npm install. This pulls React, TanStack Start, Vite, Tailwind and the Supabase client.

## 3. Environment variables
Create a .env file in the root with at least:

```
VITE_SUPABASE_URL=your Supabase project URL
VITE_SUPABASE_PUBLISHABLE_KEY=your Supabase publishable (anon) key
```

Google Maps keys (VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY and VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID) are only needed for the centre map pages. Never commit real keys.

## 4. Database
If you use your own Supabase project, apply the SQL files in supabase/migrations in order, using the Supabase CLI (supabase db push) or the SQL editor. This creates the tables for courses, enrolments, classes, certificates, talents and orders.

## 5. Edge functions
Payment, certificate, sitemap and AI content features run as edge functions in supabase/functions. Deploy them with supabase functions deploy. Payment functions need Flutterwave keys and AI functions need an OpenAI key, set as Supabase secrets, not in the repo.

## 6. Run the app
Run npm run dev. The pre-dev step generates the sitemap and llms files, then Vite starts the app at the local address it prints.

## 7. Checks
npm run lint runs ESLint, npm run test runs Vitest, and npm run build makes a production build.
