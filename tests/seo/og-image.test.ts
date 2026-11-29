import { describe, expect, it } from "vitest";
import { articleOgImage, OG_CACHE_CONTROL, parseOgInput } from "../../src/lib/og-image";
import { DEFAULT_OG_IMAGE, decodeOgKey, pageHead, ogImage } from "../../src/lib/seo";

const cardOf = (image: string) => {
  const url = new URL(image);
  expect(url.origin).toBe("https://techfaculty.ng");
  expect(url.pathname).toMatch(/^\/og-card\/[A-Za-z0-9_-]+\.jpg$/);
  return decodeOgKey(url.pathname.slice("/og-card/".length, -4))!;
};

const ogOf = (head: ReturnType<typeof pageHead>) =>
  head.meta.find((m) => "property" in m && m.property === "og:image")?.content;

describe("Automated social previews", () => {
  it("gives each article an absolute JPEG card URL used by both share tags", () => {
    const image = articleOgImage({ title: "Cybersecurity & Nigeria 2026", description: "Pay in ₦ & USD", tags: ["Career Guide"] });
    const card = cardOf(image);
    expect(card.title).toBe("Cybersecurity & Nigeria 2026");
    expect(card.category).toBe("Career Guide");
    expect(card.subtitle).toBe("Pay in ₦ & USD");
    const head = pageHead({ title: "Salaries", description: "Pay", path: "/blog/salaries", image });
    expect(head.meta.find((m) => "property" in m && m.property === "og:image")?.content).toBe(image);
    expect(head.meta.find((m) => "name" in m && m.name === "twitter:image")?.content).toBe(image);
    expect(head.meta.find((m) => "property" in m && m.property === "og:image:type")?.content).toBe("image/jpeg");
    expect(head.meta.find((m) => "property" in m && m.property === "og:image:secure_url")?.content).toBe(image);
  });
  it("preserves explicit static department, location and SIWES previews", () => {
    for (const file of ["departments/cybersecurity.jpg", "locations/lagos.jpg", "siwes.jpg", "virtual-siwes.jpg", "siwes-success-kit.jpg"]) {
      const image = ogImage(file);
      expect(pageHead({ title: "Page", description: "Description", path: "/", image }).meta.find((m) => "property" in m && m.property === "og:image")?.content).toBe(`https://techfaculty.ng/og/${file}`);
    }
  });
  it("gives pages without an image a card with their own title and section label", () => {
    const card = cardOf(ogOf(pageHead({ title: "Video Editor Side Hustle", description: "Paid weekly", path: "/side-hustles/video-editor" }))!);
    expect(card.title).toBe("Video Editor Side Hustle");
    expect(card.category).toBe("Side hustles · Paid weekly");
    expect(card.subtitle).toBe("Paid weekly");
    const home = cardOf(ogOf(pageHead({ title: "Home", description: "d", path: "/", ogTitle: "Get trained", ogSubtitle: "From ₦50,000" }))!);
    expect(home.title).toBe("Get trained");
    expect(home.category).toBe("Licensed by FMSTI through NBTI");
    expect(home.subtitle).toBe("From ₦50,000");
  });
  it("card URLs are deterministic (same text, same URL) so previews cache well", () => {
    const a = articleOgImage({ title: "T", description: "D", tags: [] });
    expect(a).toBe(articleOgImage({ title: "T", description: "D", tags: [] }));
    expect(a.endsWith(".jpg")).toBe(true);
  });
  it("does not draw a card for missing pages", () => {
    expect(ogOf(pageHead({ title: "Side Hustle Not Found", description: "x", path: "/side-hustles/x", noindex: true }))).toBe(DEFAULT_OG_IMAGE);
  });
  it("bounds public inputs and defaults to PNG", () => {
    const defaults = parseOgInput(new URL("https://techfaculty.ng/api/public/og"));
    expect(defaults.success && defaults.data.format).toBe("png");
    expect(parseOgInput(new URL(`https://techfaculty.ng/api/public/og?title=${"a".repeat(241)}`)).success).toBe(false);
    expect(parseOgInput(new URL("https://techfaculty.ng/api/public/og?format=html")).success).toBe(false);
  });
  it("uses the requested public cache durations", () => {
    expect(OG_CACHE_CONTROL).toBe("public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400");
  });
});