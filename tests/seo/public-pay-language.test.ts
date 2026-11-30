import { describe, expect, it } from "vitest";
import blogPosts from "@/data/blogPosts";
import { SERVICE_CATEGORIES, SERVICES } from "@/data/services";
import { HOW_IT_WORKS } from "@/components/services/serviceCopy";

// Bill, 30 Nov 2026: never say "salary" about how WE pay talents or what businesses pay us
// (services, families, talent pages). Blog posts, guides and the pay report are NEVER changed
// (Bill: "we cannot change anything on any of our blog... No changes whatsoever").
const serviceCopy = [JSON.stringify(SERVICE_CATEGORIES), JSON.stringify(SERVICES), ...HOW_IT_WORKS].join("\n");

describe("public pay language", () => {
  it("never uses salary wording in service and family copy", () => {
    expect(serviceCopy).not.toMatch(/\bsalar(?:y|ies|ied)\b/i);
  });

  it("uses natural pay-per-task alternatives without changing the service promise", () => {
    expect(HOW_IT_WORKS[3]).toBe("You pay per task delivered. Order more next week, or stop. No retainer, no contract.");
    expect(SERVICE_CATEGORIES.find((category) => category.slug === "content-creative")?.intro).toContain("no retainer, no contract");
    expect(SERVICE_CATEGORIES.find((category) => category.slug === "admin-support")?.intro).toContain("no retainer or long-term contract");
  });

  it("leaves blog titles exactly as published", () => {
    const cyber = blogPosts.find((post) => post.slug === "cybersecurity-salary-nigeria-2026");
    expect(cyber?.seoTitle).toBe("Cyber Security Salary in Nigeria 2026: ₦450k to ₦2M a Month");
    expect(cyber?.content).toContain("₦450,000 to ₦900,000 a month");
  });
});
