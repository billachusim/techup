import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Rich } from "@/components/work/format";

const lit = (text: string) =>
  [
    ...renderToStaticMarkup(createElement(Rich, { text })).matchAll(
      // Mentions are buttons since PR 410 (tap opens the profile card); @channel stays a span.
      /<(?:span|button)[^>]*class="rounded bg-\[#00A86B\][^>]*>([^<]*)<\/(?:span|button)>/g,
    ),
  ].map((m) => m[1]);

describe("@mentions in TF Work messages", () => {
  it("light up whole names, and stop at the end of a sentence", () => {
    expect(lit("@Tech Faculty NG\n@Scarlett\nMy class")).toEqual([
      "@Tech Faculty NG",
      "@Scarlett",
    ]);
    expect(lit("Welcome, @Salamat Alege. Your free entry task")).toEqual([
      "@Salamat Alege.",
    ]);
    expect(lit("Thanks @Mr. Autômator. for helping")).toEqual([
      "@Mr. Autômator.",
    ]);
    expect(lit("Welcome, @Charis. Your task")).toEqual(["@Charis."]);
  });
});
