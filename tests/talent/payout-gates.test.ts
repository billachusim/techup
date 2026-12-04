import { describe, expect, it } from "vitest";
import {
  accountKey,
  estimateFee,
  gateRun,
  keyMode,
  nameMatchCount,
  parseRunId,
  requiredBalance,
  sendWindowOpen,
  transferReference,
  weeklyCap,
  type PayeeFacts,
  type PayoutAccountFacts,
} from "@/lib/payout-gates";

const NOW = new Date("2026-12-11T10:00:00Z");
const OLD = "2026-11-01T00:00:00Z";

const acct = (over: Partial<PayoutAccountFacts> = {}): PayoutAccountFacts => ({
  id: "acc1",
  bankCode: "999992",
  accountNumber: "8012345678",
  accountName: "ADA CHIOMA OKEKE",
  holder: "self",
  activeSince: OLD,
  changesLast30Days: 0,
  firstTime: false,
  ...over,
});
const payee = (over: Partial<PayeeFacts> = {}): PayeeFacts => ({
  talentProfileId: "t1",
  fullName: "Ada Chioma Okeke",
  ladderStep: "Contractor",
  account: acct(),
  ...over,
});
const run = (items: { id: string; tid?: string | null; amount: number; paid?: boolean }[], payees: PayeeFacts[], shared = new Map()) =>
  gateRun(
    items.map((i) => ({ id: i.id, prId: `PR-${i.id}`, talentProfileId: i.tid === undefined ? "t1" : i.tid, amount: i.amount, alreadyPaid: i.paid })),
    new Map(payees.map((p) => [p.talentProfileId, p])),
    shared,
    NOW,
  );

describe("name match", () => {
  it("counts matching name tokens and ignores case, titles and punctuation", () => {
    expect(nameMatchCount("Ada Chioma Okeke", "OKEKE, ADA C.")).toBe(2);
    expect(nameMatchCount("Mr. Olisa Agu", "AGU OKWUOLISA EMMANUEL")).toBe(1);
    expect(nameMatchCount("Ada Okeke", "JOHN BELLO")).toBe(0);
  });
  it("passes 2+ tokens, sends 1 token to HR, blocks 0", () => {
    expect(run([{ id: "1", amount: 2000 }], [payee()])[0].gate).toBe("ok");
    expect(run([{ id: "1", amount: 2000 }], [payee({ account: acct({ accountName: "OKEKE JOHN" }) })])[0].gate).toBe("check");
    expect(run([{ id: "1", amount: 2000 }], [payee({ account: acct({ accountName: "JOHN BELLO" }) })])[0].gate).toBe("blocked");
  });
  it("lets HR/GM clear a one-token match", () => {
    expect(run([{ id: "1", amount: 2000 }], [payee({ cleared: true, account: acct({ accountName: "OKEKE JOHN" }) })])[0].gate).toBe("ok");
  });
  it("matches a minor's pay against the guardian's name and needs the guardian's WhatsApp", () => {
    const minor = payee({ fullName: "Kaylee Obi", account: acct({ holder: "guardian", guardianName: "Ngozi Obi Eze", guardianWhatsapp: "08031234567", accountName: "EZE NGOZI OBI" }) });
    expect(run([{ id: "1", amount: 1000 }], [minor])[0].gate).toBe("ok");
    const noPhone = payee({ fullName: "Kaylee Obi", account: acct({ holder: "guardian", guardianName: "Ngozi Obi Eze", guardianWhatsapp: "", accountName: "EZE NGOZI OBI" }) });
    expect(run([{ id: "1", amount: 1000 }], [noPhone])[0].gate).toBe("blocked");
  });
});

describe("accounts", () => {
  it("waits when there is no account or the name is not checked yet", () => {
    expect(run([{ id: "1", amount: 1000 }], [payee({ account: null })])[0].gate).toBe("wait");
    expect(run([{ id: "1", amount: 1000 }], [payee({ account: acct({ accountName: null }) })])[0].gate).toBe("wait");
  });
  it("waits when no talent profile matches the sheet contact", () => {
    expect(run([{ id: "1", tid: null, amount: 1000 }], [])[0].gate).toBe("wait");
  });
  it("pauses talent who share one account, except a guardian with up to 2 minors", () => {
    const key = accountKey("999992", "8012345678");
    const shared = new Map([[key, [{ talentProfileId: "t1", holder: "self" as const }, { talentProfileId: "t2", holder: "self" as const }]]]);
    expect(run([{ id: "1", amount: 1000 }], [payee()], shared)[0].gate).toBe("check");
    const g = { holder: "guardian" as const, guardianWhatsapp: "+234 803 123 4567" };
    const okShared = new Map([[key, [{ talentProfileId: "t1", ...g }, { talentProfileId: "t2", ...g }]]]);
    const minor = payee({ fullName: "Kaylee Obi", account: acct({ holder: "guardian", guardianName: "Ngozi Obi Eze", guardianWhatsapp: "08031234567", accountName: "EZE NGOZI OBI" }) });
    expect(run([{ id: "1", amount: 1000 }], [minor], okShared)[0].gate).toBe("ok");
    const three = new Map([[key, [{ talentProfileId: "t1", ...g }, { talentProfileId: "t2", ...g }, { talentProfileId: "t3", ...g }]]]);
    expect(run([{ id: "1", amount: 1000 }], [minor], three)[0].gate).toBe("check");
  });
  it("caps a new or changed account at N5,000 and rolls the rest", () => {
    const v = run(
      [{ id: "1", amount: 3000 }, { id: "2", amount: 2000 }, { id: "3", amount: 4000 }],
      [payee({ account: acct({ activeSince: "2026-12-09T00:00:00Z" }) })],
    );
    expect(v.map((x) => x.gate)).toEqual(["ok", "ok", "wait"]);
    expect(v[2].reasons.join()).toMatch(/new or changed account/);
  });
  it("pauses more than 2 bank changes in 30 days", () => {
    expect(run([{ id: "1", amount: 1000 }], [payee({ account: acct({ changesLast30Days: 3 }) })])[0].gate).toBe("check");
  });
  it("sends more than 5 first-time accounts to the GM", () => {
    const ps = Array.from({ length: 6 }, (_, n) => payee({ talentProfileId: `t${n}`, account: acct({ id: `a${n}`, accountNumber: `80123456${n}0`, firstTime: true }) }));
    const v = run(ps.map((p, n) => ({ id: String(n), tid: p.talentProfileId, amount: 1000 })), ps);
    expect(v.every((x) => x.gate === "check")).toBe(true);
    const five = ps.slice(0, 5);
    expect(run(five.map((p, n) => ({ id: String(n), tid: p.talentProfileId, amount: 1000 })), five).every((x) => x.gate === "ok")).toBe(true);
  });
});

describe("caps, duplicates and fraud", () => {
  it("applies the weekly tier cap across all of a payee's rows", () => {
    const trial = payee({ ladderStep: "Trial" });
    expect(run([{ id: "1", amount: 3000 }, { id: "2", amount: 3000 }], [trial]).map((x) => x.gate)).toEqual(["ok", "wait"]);
    expect(weeklyCap("Contractor")).toBe(20_000);
    expect(weeklyCap("Pro")).toBe(50_000);
    expect(weeklyCap("Expert")).toBeNull();
    expect(weeklyCap(null)).toBe(5_000);
  });
  it("never pays a request already paid in an earlier run", () => {
    expect(run([{ id: "1", amount: 1000, paid: true }], [payee()])[0].gate).toBe("blocked");
  });
  it("blocks a payee with an open Fraud log entry", () => {
    expect(run([{ id: "1", amount: 1000 }], [payee({ fraudOpen: true })])[0].gate).toBe("blocked");
  });
  it("blocks a zero amount", () => {
    expect(run([{ id: "1", amount: 0 }], [payee()])[0].gate).toBe("blocked");
  });
});

describe("money and timing", () => {
  it("needs the full amounts plus our fees; talents never pay fees", () => {
    expect(requiredBalance([{ amount: 5000, fee: 10.75 }, { amount: 20000, fee: 26.88 }])).toEqual({ total: 25000, fees: 37.63, required: 25037.63 });
    expect(estimateFee(5000)).toBe(10.75);
    expect(estimateFee(20000)).toBe(26.88);
  });
  it("builds a stable transfer reference per request and run", () => {
    expect(transferReference("PR-061", "RUN-2026-12-11")).toBe("PR-061_RUN-2026-12-11");
  });
  it("reads run ids and opens sending at 10:00 WAT on pay day", () => {
    expect(parseRunId("RUN-2026-12-11")).toEqual({ payDate: "2026-12-11" });
    expect(parseRunId("RUN-2026-12-11-B")).toEqual({ payDate: "2026-12-11" });
    expect(parseRunId("2026-12-11")).toBeNull();
    expect(sendWindowOpen("2026-12-11", new Date("2026-12-11T08:59:00Z"))).toBe(false);
    expect(sendWindowOpen("2026-12-11", new Date("2026-12-11T09:00:00Z"))).toBe(true);
  });
  it("tells test keys from live keys", () => {
    expect(keyMode("FLWSECK_TEST-abc-X")).toBe("test");
    expect(keyMode("FLWSECK-abc-X")).toBe("live");
  });
});
