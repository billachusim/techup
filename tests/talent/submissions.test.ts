import { describe, expect, it } from "vitest";
import {
  aiMayJudge,
  aiOutcome,
  claimStatusFor,
  cleanLinks,
  evidenceKey,
  highestSub,
  isSpotCheck,
  statusFromSheet,
  subNumber,
} from "../../src/lib/talent-submissions";
import { checkFiles } from "../../src/lib/talent-submissions.server";

describe("evidenceKey (same rule as the sheet's Evidence items column E)", () => {
  it("matches a Drive/Docs file however it is linked", () => {
    const a = evidenceKey(
      "url",
      "https://docs.google.com/document/d/12FJYwAbCdEfGhIjKlMnOpQr/edit?usp=sharing",
    );
    const b = evidenceKey(
      "url",
      "https://drive.google.com/file/d/12FJYwAbCdEfGhIjKlMnOpQr/view",
    );
    expect(a).toBe("drive:12FJYwAbCdEfGhIjKlMnOpQr");
    expect(b).toBe(a);
  });
  it("normalises links and phones", () => {
    expect(
      evidenceKey("url", "https://www.TikTok.com/@x/video/1?lang=en#top"),
    ).toBe("tiktok.com/@x/video/1");
    expect(evidenceKey("url", "http://m.facebook.com/post/9///")).toBe(
      "facebook.com/post/9",
    );
    expect(evidenceKey("phone", "+234 806 859 7140")).toBe("8068597140");
    expect(evidenceKey("text", " Hello ")).toBe("text:hello");
  });
});

describe("cleanLinks", () => {
  it("splits, trims punctuation, drops repeats and non-links, max 10", () => {
    expect(
      cleanLinks(
        "see https://a.com/x, https://a.com/x\nhttps://b.ng/y). not-a-link",
      ),
    ).toEqual(["https://a.com/x", "https://b.ng/y"]);
    expect(
      cleanLinks(Array.from({ length: 12 }, (_, i) => `https://s${i}.com`)),
    ).toHaveLength(10);
  });
});

describe("aiMayJudge (no AI credits on images, flyers, videos or paid work)", () => {
  const base = {
    taskId: "WRI-02",
    isEntry: true,
    fileCount: 0,
    linkCount: 1,
    dupOtherTalent: 0,
    dupSameTalent: 0,
  };
  it("judges a one-link text free entry", () => {
    expect(aiMayJudge(base)).toBe(true);
    expect(aiMayJudge({ ...base, taskId: "adm-01" })).toBe(true);
  });
  it("leaves everything else to the desk", () => {
    expect(aiMayJudge({ ...base, isEntry: false })).toBe(false);
    expect(aiMayJudge({ ...base, fileCount: 1 })).toBe(false);
    expect(aiMayJudge({ ...base, linkCount: 2 })).toBe(false);
    expect(aiMayJudge({ ...base, linkCount: 0 })).toBe(false);
    expect(aiMayJudge({ ...base, dupOtherTalent: 1 })).toBe(false);
    expect(aiMayJudge({ ...base, dupSameTalent: 1 })).toBe(false);
    expect(aiMayJudge({ ...base, taskId: "COM-02" })).toBe(false);
    expect(aiMayJudge({ ...base, taskId: "DES-01" })).toBe(false);
  });
});

describe("aiOutcome", () => {
  const r = (
    verdict: "reviewed" | "needs_changes",
    score: number,
    confidence: number,
  ) => ({ verdict, score, confidence, feedback: "" });
  it("approves only clearly good work it is sure of", () => {
    expect(aiOutcome(r("reviewed", 80, 0.8))).toBe("approve");
    expect(aiOutcome(r("reviewed", 76, 0.9))).toBe("desk");
    expect(aiOutcome(r("reviewed", 90, 0.7))).toBe("desk");
  });
  it("returns confident needs-changes, else desk", () => {
    expect(aiOutcome(r("needs_changes", 30, 0.6))).toBe("needs_changes");
    expect(aiOutcome(r("needs_changes", 30, 0.5))).toBe("desk");
  });
});

it("spot-checks every 5th AI approval", () => {
  expect([1, 2, 3, 4, 5, 6, 10].map(isSpotCheck)).toEqual([
    false,
    false,
    false,
    false,
    true,
    false,
    true,
  ]);
  expect(isSpotCheck(0)).toBe(false);
});

describe("statusFromSheet (only the desks' words move the talent's task)", () => {
  it("reads paid, redo, rejected, approved, fixes", () => {
    expect(
      statusFromSheet({
        sub: "SUB-00401",
        gm: "approved",
        status: "paid in RUN-0012",
      }),
    ).toBe("paid");
    expect(
      statusFromSheet({
        sub: "x",
        gm: "approved",
        status: "paid in RUN-1",
        payReview: "redo",
      }),
    ).toBe("paid");
    expect(
      statusFromSheet({ sub: "x", gm: "approved", payReview: "Redo" }),
    ).toBe("needs_changes");
    expect(statusFromSheet({ sub: "x", gm: "Rejected" })).toBe("rejected");
    expect(statusFromSheet({ sub: "x", gm: "not approved (Thursday)" })).toBe(
      "rejected",
    );
    expect(statusFromSheet({ sub: "x", gm: " Approved " })).toBe("approved");
    expect(statusFromSheet({ sub: "x", gm: "fix needed" })).toBe(
      "needs_changes",
    );
    expect(statusFromSheet({ sub: "x", hr: "need more" })).toBe(
      "needs_changes",
    );
    expect(statusFromSheet({ sub: "x", hr: "fail", gm: "held" })).toBe(
      "in_review",
    );
  });
  it("keeps holds and pending reviews as In review", () => {
    for (const gm of [
      "held",
      "pending final review",
      "pending: good standing",
      "",
    ])
      expect(statusFromSheet({ sub: "x", gm, hr: "pass" })).toBe("in_review");
  });
});

it("maps SUB status to the claim", () => {
  expect(claimStatusFor("needs_changes")).toBe("claimed");
  expect(claimStatusFor("in_review")).toBe("submitted");
  expect(claimStatusFor("rejected")).toBe("released");
  expect(claimStatusFor("paid")).toBe("paid");
});

it("reads SUB numbers", () => {
  expect(subNumber("SUB-00412")).toBe(412);
  expect(subNumber("sub-7")).toBe(7);
  expect(subNumber("PR-00412")).toBeNull();
  expect(highestSub(["SUB-00334", "", null, "SUB-00012", "junk"])).toBe(334);
});

describe("checkFiles", () => {
  const uid = "11111111-1111-1111-1111-111111111111";
  it("website photos must be the talent's own images in task-proofs", () => {
    expect(
      checkFiles(
        [{ bucket: "task-proofs", path: `${uid}/c/1.jpg` }],
        "website",
        uid,
      ),
    ).toBeNull();
    expect(
      checkFiles(
        [{ bucket: "task-proofs", path: `someone/c/1.jpg` }],
        "website",
        uid,
      ),
    ).toMatch(/can't be used/);
    expect(
      checkFiles(
        [{ bucket: "task-proofs", path: `${uid}/c/1.mp4` }],
        "website",
        uid,
      ),
    ).toMatch(/Photos only/);
    expect(
      checkFiles(
        [{ bucket: "chat-files", path: `${uid}/1.jpg` }],
        "website",
        uid,
      ),
    ).toMatch(/can't be used/);
    expect(checkFiles([{ url: "https://x.com/f" }], "website", uid)).toMatch(
      /can't be used/,
    );
    expect(
      checkFiles(
        Array.from({ length: 11 }, (_, i) => ({
          bucket: "task-proofs" as const,
          path: `${uid}/${i}.png`,
        })),
        "website",
        uid,
      ),
    ).toMatch(/Up to 10/);
  });
  it("TF Work files come from chat attachments", () => {
    expect(
      checkFiles(
        [
          { bucket: "chat-files", path: "conv/a.mp4" },
          { url: "https://slack.com/f" },
        ],
        "tf_work",
        null,
      ),
    ).toBeNull();
    expect(
      checkFiles(
        [{ bucket: "chat-files", path: "conv/../x" }],
        "tf_work",
        null,
      ),
    ).toMatch(/can't be used/);
  });
});

it("matches a website Drive link with a desk's bare Drive id", async () => {
  const { matchKeys } = await import("../../src/lib/talent-submissions.server");
  expect(
    matchKeys(["drive:1kgIKXFMRUyFK0CJVoNGza67kiNncQ7Vc", "a.com/x"]),
  ).toEqual([
    "drive:1kgIKXFMRUyFK0CJVoNGza67kiNncQ7Vc",
    "a.com/x",
    "file:1kgikxfmruyfk0cjvongza67kinncq7vc",
  ]);
});
