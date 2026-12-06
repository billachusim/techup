import { describe, expect, it } from "vitest";
import {
  familyForReviewerRole,
  isDrift,
  REVIEWER_ROLES,
  scoreTrial,
  shouldPause,
  validGrade,
} from "@/lib/reviewers";
import { TASK_FAMILIES } from "@/lib/task-bank";

const t = (pairs: [number, number][]) =>
  pairs.map(([ours, theirs]) => ({ ours, theirs }));

describe("reviewer trial", () => {
  it("passes a reviewer stricter than our bar (our 5 -> 3, our 6-7 -> 5)", () => {
    expect(
      scoreTrial(
        t([
          [5, 3],
          [6, 5],
          [7, 5],
          [8, 6],
          [5, 3],
        ]),
      ).passed,
    ).toBe(true);
  });
  it("fails anyone more lenient than us on any item", () => {
    expect(
      scoreTrial(
        t([
          [5, 6],
          [6, 4],
          [7, 5],
          [8, 6],
          [5, 3],
        ]),
      ).passed,
    ).toBe(false);
  });
  it("fails a copy of our grades (not strict enough)", () => {
    expect(
      scoreTrial(
        t([
          [5, 5],
          [6, 6],
          [7, 7],
          [8, 8],
          [5, 5],
        ]),
      ).passed,
    ).toBe(false);
  });
  it("fails someone who grades everything 0", () => {
    expect(
      scoreTrial(
        t([
          [5, 0],
          [6, 0],
          [7, 0],
          [8, 0],
          [5, 0],
        ]),
      ).passed,
    ).toBe(false);
  });
  it("needs all five items", () => {
    expect(scoreTrial(t([[5, 3]])).passed).toBe(false);
  });
});

describe("reviewer rules", () => {
  it("has one listing per task family", () => {
    for (const f of TASK_FAMILIES)
      expect(familyForReviewerRole(REVIEWER_ROLES[f])).toBe(f);
  });
  it("spots drift and pauses after two", () => {
    expect(isDrift(8, 5)).toBe(true);
    expect(isDrift(8, 6)).toBe(false);
    expect(shouldPause(2)).toBe(true);
    expect(shouldPause(1)).toBe(false);
  });
  it("takes grades 0-10 in half steps", () => {
    expect(validGrade(7.5)).toBe(true);
    expect(validGrade(11)).toBe(false);
    expect(validGrade(7.3)).toBe(false);
  });
});
