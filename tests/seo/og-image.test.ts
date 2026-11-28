import { describe, expect, it } from "vitest";
import { articleOgImage, OG_CACHE_CONTROL, parseOgInput } from "../../src/lib/og-image";
import { DEFAULT_OG_IMAGE, pageHead, ogImage } from "../../src/lib/seo";

const ogOf = (head: ReturnType<typeof pageHead>) =>
  head.meta.find((m) => "property" in m && m.property === "og:image")?.content;

describe("Automated social previews", () => {
  it("gives each article an absolute encoded URL used by both share tags", () => {
    const image = articleOgImage({ title: "Cybersecurity & Nigeria 2026", description: "Pay in ₦ & USD", tags: ["Career Guide"] });
    const url = new URL(image);
    expect(url.origin + url.pathname).toBe("https://techfaculty.ng/api/public/og");
    expect(url.searchParams.get("title")).toBe("Cybersecurity & Nigeria 2026");
    expect(url.searchParams.get("category")).toBe("Career Guide");
    const head = pageHead({ title: "Salaries", description: "Pay", path: "/blog/salaries", image });
    expect(head.meta.find((m) => "property" in m && m.property === "og:image")?.content).toBe(image);
    expect(head.meta.find((m) => "name" in m && m.name === "twitter:image")?.content).toBe(image);
  });
  it("preserves explicit static department, location and SIWES previews", () => {
    for (const file of ["departments/cybersecurity.jpg", "locations/lagos.jpg", "siwes.jpg", "virtual-siwes.jpg", "siwes-success-kit.jpg"]) {
      const image = ogImage(file);
      expect(pageHead({ title: "Page", description: "Description", path: "/", image }).meta.find((m) => "property" in m && m.property === "og:image")?.content).toBe(`https://techfaculty.ng/og/${file}`);
    }
  });
  it("gives pages without an image a card with their own title and section label", () => {
    const url = new URL(ogOf(pageHead({ title: "Video Editor Side Hustle", description: "Paid weekly", path: "/side-hustles/video-editor" }))!);
    expect(url.pathname).toBe("/api/public/og");
    expect(url.searchParams.get("title")).toBe("Video Editor Side Hustle");
    expect(url.searchParams.get("category")).toBe("Side hustles · Paid weekly");
    expect(url.searchParams.get("subtitle")).toBe("Paid weekly");
    const home = new URL(ogOf(pageHead({ title: "Home", description: "d", path: "/", ogTitle: "Get trained", ogSubtitle: "From ₦50,000" }))!);
    expect(home.searchParams.get("title")).toBe("Get trained");
    expect(home.searchParams.get("category")).toBe("Licensed by FMSTI through NBTI");
    expect(home.searchParams.get("subtitle")).toBe("From ₦50,000");
  });
  it("keeps blog article card URLs unchanged so cached previews stay valid", () => {
    expect(articleOgImage({ title: "T", description: "D", tags: [] })).toBe("https://techfaculty.ng/api/public/og?title=T&category=Career+guide&subtitle=D&v=1");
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