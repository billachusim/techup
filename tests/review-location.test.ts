import { describe, expect, it } from "vitest";
import { reviewCampusFor } from "@/lib/review-location";
import type { Campus } from "@/data/campuses";

const c = (city: string, state: string, id?: string) => ({ city, state, googlePlaceId: id, name: city }) as unknown as Campus;
const list = [c("Nnewi", "Anambra", "a"), c("Awka", "Anambra", "b"), c("Onitsha", "Anambra", "c"), c("Lagos", "Lagos")];

describe("reviewCampusFor", () => {
  it("uses the student's own city", () => {
    expect(reviewCampusFor("Awka, Anambra", "u1", list)?.city).toBe("Awka");
    expect(reviewCampusFor("onitsha", "u1", list)?.city).toBe("Onitsha");
  });
  it("spreads state-only students across that state's live profiles", () => {
    const picks = new Set(["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8"].map((u) => reviewCampusFor("Anambra State", u, list)?.city));
    expect(picks.size).toBeGreaterThan(1);
  });
  it("hides when there is no live profile in their city or state", () => {
    expect(reviewCampusFor("Lagos", "u1", list)).toBeNull();
    expect(reviewCampusFor("Kano", "u1", list)).toBeNull();
    expect(reviewCampusFor("", "u1", list)).toBeNull();
  });
});
