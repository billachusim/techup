import { describe, expect, it } from "vitest";
import { PRODUCTS, certifiedTestPath } from "../../supabase/functions/_shared/products.ts";
import { CERTIFIED, CERTIFIED_TRACKS } from "../../src/data/certified";
import { CERTIFIED_QUESTIONS } from "../../src/lib/certified-questions.server";
import { gradeAnswers, publicQuestions, submitCertified, type Db } from "../../src/lib/certified.server";

// Minimal in-memory stand-in for the admin client: just what certified.server uses.
function fakeDb(tables: Record<string, Record<string, unknown>[]>): Db {
  return {
    from(table: string) {
      const rows = (tables[table] ??= []);
      let filtered = rows;
      const api: Record<string, unknown> = {
        select: () => api,
        eq: (k: string, v: unknown) => ((filtered = filtered.filter((r) => r[k] === v)), api),
        order: () => Promise.resolve({ data: filtered }),
        maybeSingle: () => Promise.resolve({ data: filtered[0] ?? null }),
        insert: (row: Record<string, unknown>) => {
          const saved = { id: `id-${rows.length + 1}`, ...row };
          rows.push(saved);
          const done = Promise.resolve({ error: null });
          return Object.assign(done, { select: () => ({ single: () => Promise.resolve({ data: saved, error: null }) }) });
        },
        update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      };
      return api;
    },
  };
}

const correct = (track: keyof typeof CERTIFIED_QUESTIONS) => CERTIFIED_QUESTIONS[track].map((q) => q.a);

describe("Tech Faculty Certified", () => {
  it("costs ₦3,500 and links to the test", () => {
    expect(PRODUCTS.certified_exam.priceNGN).toBe(3500);
    expect(certifiedTestPath("TFO-1")).toBe("/certified/take?ref=TFO-1");
  });

  it("has 20 questions per track with valid answers", () => {
    for (const t of CERTIFIED_TRACKS) {
      const bank = CERTIFIED_QUESTIONS[t.id];
      expect(bank).toHaveLength(CERTIFIED.questions);
      for (const q of bank) expect(q.o[q.a]).toBeTruthy();
    }
  });

  it("never sends answers to the browser", () => {
    const qs = publicQuestions("cybersecurity-basics");
    expect(qs[0]).not.toHaveProperty("a");
  });

  it("grades on the server", () => {
    expect(gradeAnswers("digital-marketing", correct("digital-marketing"))).toBe(20);
    expect(gradeAnswers("digital-marketing", [])).toBe(0);
  });

  const paidOrder = { id: "order-1", tx_ref: "TFO-ABC", name: "Ada", email: "ada@example.com", status: "paid", items: ["certified_exam"] };

  it("issues a certificate on a pass", async () => {
    const tables: Record<string, Record<string, unknown>[]> = { product_orders: [paidOrder] };
    const sent: string[] = [];
    const r = await submitCertified(
      fakeDb(tables),
      { ref: "TFO-ABC", track: "ai-productivity", name: "Ada Obi", answers: correct("ai-productivity") },
      async (to) => void sent.push(to),
    );
    expect(r).toMatchObject({ ok: true, passed: true, score: 20 });
    expect(tables.certificates?.[0]).toMatchObject({ student_name: "Ada Obi", course_name: "Tech Faculty Certified: AI & Digital Productivity" });
    expect(sent).toEqual(["ada@example.com"]);
  });

  it("allows one retake on the same track, then stops", async () => {
    const tables: Record<string, Record<string, unknown>[]> = { product_orders: [paidOrder] };
    const db = fakeDb(tables);
    const wrong = { ref: "TFO-ABC", track: "intro-programming", name: "Ada Obi", answers: [] };
    expect(await submitCertified(db, wrong)).toMatchObject({ ok: true, passed: false, attemptsLeft: 1 });
    expect(await submitCertified(db, { ...wrong, track: "digital-marketing" })).toMatchObject({ ok: false, status: 400 });
    expect(await submitCertified(db, wrong)).toMatchObject({ ok: true, passed: false, attemptsLeft: 0 });
    expect(await submitCertified(db, wrong)).toMatchObject({ ok: false, status: 409 });
    expect(tables.certificates ?? []).toHaveLength(0);
  });

  it("refuses unpaid or unknown orders", async () => {
    const db = fakeDb({ product_orders: [{ ...paidOrder, status: "pending" }] });
    expect(await submitCertified(db, { ref: "TFO-ABC", track: "ai-productivity", name: "Ada", answers: [] })).toMatchObject({ ok: false, status: 402 });
    expect(await submitCertified(db, { ref: "nope", track: "ai-productivity", name: "Ada", answers: [] })).toMatchObject({ ok: false, status: 404 });
  });
});
