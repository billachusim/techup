import { describe, expect, it } from "vitest";
import { countDistinctTalents } from "@/lib/talent-total.server";

describe("total talents", () => {
  it("counts each person once across site accounts and Slack, by email", () => {
    const site = [{ key: "p1", email: "Ada@x.com" }, { key: "p2", email: null }, { key: "p3", email: "bo@x.com" }];
    const slack = [{ key: "s1", email: "ada@x.com " }, { key: "s2", email: "chi@x.com" }, { key: "s3" }];
    expect(countDistinctTalents([site, slack])).toBe(5);
  });
});
