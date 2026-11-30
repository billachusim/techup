import { describe, expect, it } from "vitest";
import blogPosts from "@/data/blogPosts";
import servicesBlogPosts from "@/data/servicesBlogPosts";
import { blogCategories } from "@/data/blogCategories";
import { departments } from "@/data/departments";
import { SERVICE_CATEGORIES, SERVICES } from "@/data/services";
import { HOW_IT_WORKS } from "@/components/services/serviceCopy";
import { REPORT, SOURCES } from "@/data/salaryReport";

const withoutLinkDestinations = (value: string) => value
  .replace(/https?:\/\/[^\s)"'`]+/g, "")
  .replace(/\]\(\/[^)]+\)/g, "](link)");

const postCopy = (posts: typeof blogPosts) => posts.flatMap((post) => [
  post.title,
  post.seoTitle ?? "",
  post.description,
  withoutLinkDestinations(post.content),
  ...post.tags,
]);

const publicCopy = [
  ...postCopy(blogPosts),
  ...postCopy(servicesBlogPosts),
  ...blogCategories.flatMap((category) => [category.title, category.description, category.intro, ...category.keywords]),
  ...departments.flatMap((department) => [
    department.title, department.tagline, department.description, department.metaTitle,
    department.metaDescription, department.intro, ...department.keywords,
    ...department.outcomes.flatMap((outcome) => [outcome.role, outcome.salary]),
    ...department.faqs.flatMap((faq) => [faq.q, faq.a]),
  ]),
  JSON.stringify(SERVICE_CATEGORIES),
  JSON.stringify(SERVICES),
  ...HOW_IT_WORKS,
  REPORT.title,
  ...Object.values(SOURCES).flatMap((source) => [source.name, source.note]),
].join("\n");

describe("public pay language", () => {
  it("never uses salary wording in public copy or public metadata", () => {
    expect(publicCopy).not.toMatch(/\bsalar(?:y|ies|ied)\b/i);
  });

  it("uses natural pay-per-task alternatives without changing the service promise", () => {
    expect(HOW_IT_WORKS[3]).toBe("You pay per task delivered. Order more next week, or stop. No retainer, no contract.");
    expect(SERVICE_CATEGORIES.find((category) => category.slug === "content-creative")?.intro).toContain("no retainer, no contract");
    expect(SERVICE_CATEGORIES.find((category) => category.slug === "admin-support")?.intro).toContain("no retainer or long-term contract");
  });

  it("keeps the cited pay figures exactly intact", () => {
    const react = blogPosts.find((post) => post.slug === "react-developer-salary-nigeria-2026");
    const cyber = blogPosts.find((post) => post.slug === "cybersecurity-salary-nigeria-2026");
    expect(react?.content).toContain("| Junior (0–1 yr) | 250,000 – 500,000 | 800 – 1,800 |");
    expect(cyber?.content).toContain("₦450,000 to ₦900,000 a month");
    expect(cyber?.content).toContain("₦1.5 million to ₦2 million a month");
  });
});
