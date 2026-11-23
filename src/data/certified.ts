/**
 * Public facts about the Tech Faculty Certified test (no answers here: the
 * question bank lives in src/lib/certified-questions.server.ts).
 * Bill, 23 Nov 2026: the free bootcamp completion certificate stays free; this
 * is a separate, assessed certificate anyone can earn for ₦3,500.
 */
import { PRODUCTS } from "../../supabase/functions/_shared/products.ts";

export const CERTIFIED = {
  name: "Tech Faculty Certified",
  priceNGN: PRODUCTS.certified_exam.priceNGN,
  questions: 20,
  passMark: 14,
  attempts: 2,
  minutes: 30,
};

export type CertifiedTrackId = "ai-productivity" | "intro-programming" | "digital-marketing" | "cybersecurity-basics";

export const CERTIFIED_TRACKS: { id: CertifiedTrackId; name: string; blurb: string }[] = [
  {
    id: "ai-productivity",
    name: "AI & Digital Productivity",
    blurb: "Prompting, everyday AI tools, spreadsheets, email and safe use of AI at work.",
  },
  {
    id: "intro-programming",
    name: "Introduction to Programming",
    blurb: "Variables, conditions, loops, functions, HTML basics and Git.",
  },
  {
    id: "digital-marketing",
    name: "Digital Marketing",
    blurb: "Social media, SEO, Google Business Profile, ads basics and measuring results.",
  },
  {
    id: "cybersecurity-basics",
    name: "Cybersecurity Basics",
    blurb: "Passwords and 2FA, phishing, safe browsing, backups and protecting data.",
  },
];

export const isCertifiedTrack = (v: unknown): v is CertifiedTrackId =>
  CERTIFIED_TRACKS.some((t) => t.id === v);

export const certifiedTrackName = (id: CertifiedTrackId) =>
  CERTIFIED_TRACKS.find((t) => t.id === id)!.name;
