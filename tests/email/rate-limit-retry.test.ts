import { describe, expect, it, vi } from "vitest";
import { EmailAPIError } from "@lovable.dev/email-js";
import { withRateLimitRetry } from "@/lib/email-templates/send-email";

describe("withRateLimitRetry", () => {
  it("retries a rate-limited send and then succeeds", async () => {
    vi.useFakeTimers();
    let calls = 0;
    const p = withRateLimitRetry(async () => {
      calls++;
      if (calls < 3) throw new EmailAPIError(429, "rate limited", 1, "rate_limited");
      return "ok";
    });
    await vi.runAllTimersAsync();
    await expect(p).resolves.toBe("ok");
    expect(calls).toBe(3);
    vi.useRealTimers();
  });

  it("does not retry other errors", async () => {
    let calls = 0;
    await expect(
      withRateLimitRetry(async () => {
        calls++;
        throw new EmailAPIError(400, "bad", null, "invalid");
      }),
    ).rejects.toThrow("bad");
    expect(calls).toBe(1);
  });
});
