import { describe, expect, it } from "vitest";
import { cleanTask, mapClaimStatus, naira } from "@/lib/task-bank";

describe("task bank", () => {
  it("keeps public fields only and validates ids", () => {
    const t = cleanTask({ id: "DEV-01", family: "Developers & testers", title: "Test a site", useAs: "both", trialPay: "N2,000 per approved report", doneWhen: "5 issues", status: "live" }, 0);
    expect(t).toMatchObject({ id: "DEV-01", use_as: "both", trial_pay: "N2,000 per approved report", status: "live" });
    expect(Object.keys(t!)).not.toContain("effort");
    expect(cleanTask({ id: "", family: "x", title: "y" }, 0)).toBeNull();
    expect(cleanTask({ id: "HOW IT WORKS", family: "x", title: "y" }, 0)).toBeNull();
  });
  it("maps sheet status words", () => {
    expect(mapClaimStatus("Submitted 27 Nov")).toBe("submitted");
    expect(mapClaimStatus("approved")).toBe("approved");
    expect(mapClaimStatus("Paid")).toBe("paid");
    expect(mapClaimStatus("rejected")).toBe("released");
    expect(mapClaimStatus("")).toBeNull();
    expect(mapClaimStatus("whatever")).toBeNull();
  });
  it("shows naira", () => {
    expect(naira("N2,000 per approved report")).toBe("₦2,000 per approved report");
  });
});
