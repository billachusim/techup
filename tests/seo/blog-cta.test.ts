import { describe, expect, it } from "vitest";
import { blogCtaFor, blogCtaKind } from "../../src/lib/blog-cta";
import blogPosts from "../../src/data/blogPosts";

const kindOf = (slug: string) => {
  const p = blogPosts.find((x) => x.slug === slug);
  if (!p) throw new Error(`missing post ${slug}`);
  return blogCtaKind(p);
};

describe("blog mid-article call to action", () => {
  it("matches the offer to why the reader came", () => {
    expect(kindOf("cost-to-build-a-website-in-nigeria-2026")).toBe("business");
    expect(kindOf("remote-ai-jobs-for-nigerians-platforms-that-pay-dollars-2026")).toBe("earn");
    expect(kindOf("cybersecurity-salary-nigeria-2026")).toBe("learn");
  });
  it("only links to pages that exist", () => {
    for (const p of blogPosts) {
      const cta = blogCtaFor(p);
      for (const href of [cta.primary.href, cta.secondary.href]) expect(["/services", "/business", "/talent", "/careers", "/departments"]).toContain(href);
    }
  });
});

describe("blogCtaKind wording", () => {
  it("does not read 'learn' as 'earn'", () => {
    expect(blogCtaKind({ slug: "x", title: "Learn web development in Nigeria", tags: ["Web & Software Development", "learn coding Nigeria"] })).toBe("learn");
  });
});
