import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));
import { groupApplications } from "../../src/lib/applications-digest.server";

describe("applications digest", () => {
  it("groups applications by role, busiest first, with a few names", () => {
    const rows = groupApplications(
      [
        { created_at: "", talent_profiles: { full_name: "Ada" }, talent_roles: { title: "Lead Tutor" } },
        { created_at: "", talent_profiles: { full_name: "Chidi" }, talent_roles: { title: "AI Video Creator" } },
        { created_at: "", talent_profiles: { full_name: "Ngozi" }, talent_roles: { title: "AI Video Creator" } },
        { created_at: "", talent_profiles: null, talent_roles: null },
      ],
      1,
    );
    expect(rows[0]).toEqual({ role: "AI Video Creator", count: 2, names: ["Chidi"] });
    expect(rows.map((r) => r.role)).toEqual(["AI Video Creator", "Lead Tutor", "Unknown role"]);
  });
});

describe("applications digest headline", () => {
  it("names applications and automatic matches", async () => {
    const { digestHeadline } = await import("../../src/lib/email-templates/admin");
    expect(digestHeadline(3, 0)).toBe("3 new applications");
    expect(digestHeadline(1, 2)).toBe("1 new application and 2 new automatic matches");
    expect(digestHeadline(0, 1)).toBe("1 new automatic match");
  });
});
