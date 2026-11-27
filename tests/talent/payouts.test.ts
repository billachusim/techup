import { describe, expect, it } from "vitest";
import { byMonth, byTask, mapKind, mapStatus, parseAmount, summarise, type Payout } from "@/lib/talent-payouts";

describe("talent payouts", () => {
  it("maps Finance statuses", () => {
    expect(mapStatus("confirmed")).toBe("paid");
    expect(mapStatus("paid")).toBe("paid");
    expect(mapStatus("sent to accountant")).toBe("approved");
    expect(mapStatus("approved")).toBe("approved");
    expect(mapStatus("requested")).toBe("pending");
    expect(mapStatus("rejected")).toBeNull();
    expect(mapStatus("held: Bill budget review")).toBeNull();
  });
  it("classifies kinds and amounts", () => {
    expect(mapKind("Bonus", "10-task milestone")).toBe("bonus");
    expect(mapKind("Rep pay", "10% commission on GBP sale")).toBe("commission");
    expect(mapKind("", "Flyer post x4")).toBe("task");
    expect(parseAmount("N7,200")).toBe(7200);
    expect(parseAmount("abc")).toBeNull();
  });
  it("summarises totals", () => {
    const rows: Payout[] = [
      { id: "1", payout_date: "2026-11-20", task: "AI video", kind: "task", status: "paid", amount: 5000, currency: "NGN" },
      { id: "2", payout_date: "2026-10-02", task: "AI video", kind: "task", status: "paid", amount: 2000, currency: "NGN" },
      { id: "3", payout_date: "2026-11-27", task: "Flyer post", kind: "task", status: "approved", amount: 1000, currency: "NGN" },
      { id: "4", payout_date: null, task: "QA report", kind: "task", status: "pending", amount: 1500, currency: "NGN" },
    ];
    const s = summarise(rows, new Date("2026-11-26T12:00:00Z"));
    expect(s).toMatchObject({ total: 7000, upcoming: 1000, pending: 1500, paidThisMonth: 5000, paidThisMonthCount: 1 });
    expect(byTask(rows)).toEqual([{ task: "AI video", total: 7000 }]);
    expect(byMonth(rows)).toEqual([{ month: "2026-10", total: 2000 }, { month: "2026-11", total: 5000 }]);
  });
});

import { isPeoplePayRow, payeeLabel } from "@/lib/talent-payouts";
describe("people pay rows", () => {
  it("keeps talent pay only; drops salaries, refunds, vendors and subscriptions", () => {
    expect(isPeoplePayRow("Rep pay (pay per task)", "Olisa (OLISA01, Aboutbot field rep, Nnewi)")).toBe(true);
    expect(isPeoplePayRow("Staff salary", "MTech / Emtech (EmTech Hub, staff)")).toBe(false);
    expect(isPeoplePayRow("Tutor pay (final)", "Paschal")).toBe(false);
    expect(isPeoplePayRow("Location manager (special package)", "Dave")).toBe(false);
    expect(isPeoplePayRow("Content creator (trial)", "Irene Okeke")).toBe(true);
    expect(isPeoplePayRow("Location visits (pay per task)", "Marius Onuorah (TIC trips / location visitor)")).toBe(false);
    expect(isPeoplePayRow("Rep pay (TIC visit, pay per task)", "Phillip Udo Okon (TIC Uyo visit rep)")).toBe(false);
    expect(isPeoplePayRow("Rep pay", "Oluwafemi (TIC rep)")).toBe(false);
    expect(isPeoplePayRow("Side hustle paid task (business track)", "Cleopatra")).toBe(true);
    expect(isPeoplePayRow("Founder reimbursement", "Bill (personal Moniepoint)")).toBe(false);
    expect(isPeoplePayRow("Ads", "Nairaland banner ads")).toBe(false);
    expect(isPeoplePayRow("Domain renewal", "Truehost Nigeria")).toBe(false);
    expect(isPeoplePayRow("Refund received (money in)", "Fannabe")).toBe(false);
    expect(isPeoplePayRow("Class transport reimbursement", "ZIGGYCONNECT")).toBe(false);
    expect(isPeoplePayRow("Reimbursement", "Chukwuoke Emmanuella")).toBe(false);
  });
  it("shortens payee names", () => {
    expect(payeeLabel("Olisa (OLISA01, Aboutbot field rep, Nnewi)")).toBe("Olisa");
    expect(payeeLabel("Jennifer / Nwaonyeoma Kosiso")).toBe("Jennifer");
    expect(payeeLabel("Irene Okeke")).toBe("Irene Okeke");
  });
});
