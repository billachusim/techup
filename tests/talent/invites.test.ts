import { describe, expect, it } from "vitest";
import { inviteTally } from "@/lib/talent-invites";

const row = (id: string, phone: string, invited_by: string | null, created_at = "2026-11-26T10:00:00Z", skills = ["Design"], full_name = `P${id}`) => ({
  id, full_name, phone, skills, invited_by, created_at,
});
const since = new Date("2026-11-25T00:00:00Z");

describe("inviteTally", () => {
  it("groups by inviter phone in any format and pays per 10", () => {
    const rows = Array.from({ length: 11 }, (_, i) => row(String(i), `0803000000${i % 10}${i >= 10 ? "9" : ""}`.slice(-11), i % 2 ? "0812 345 6789" : "+2348123456789"));
    const t = inviteTally(rows, since);
    expect(t).toHaveLength(1);
    expect(t[0].count).toBe(11);
    expect(t[0].payNGN).toBe(1000);
  });
  it("skips duplicate phones, old signups, no skills and self-invites", () => {
    const t = inviteTally(
      [
        row("a", "08030000001", "Ada", "2026-11-20T00:00:00Z"),
        row("b", "+2348030000001", "Ada"),
        row("c", "08030000002", "Ada", undefined, []),
        row("d", "08030000003", "08030000003"),
        row("e", "08030000004", "ada "),
      ],
      since,
    );
    expect(t).toEqual([{ inviter: "ada", count: 1, payNGN: 0, names: ["Pe"] }]);
  });
});
