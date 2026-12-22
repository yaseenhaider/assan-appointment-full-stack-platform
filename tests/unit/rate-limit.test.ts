import { describe, expect, it } from "vitest";
import { checkRateLimit, clearRateLimit } from "@/backend/lib/rate-limit";

describe("backend/lib/rate-limit — Auth Rate Limiter", () => {
  it("allows requests within the threshold and blocks excess attempts", () => {
    const key = "unit:login:test@assan.com";
    clearRateLimit(key);

    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);

    const fourth = checkRateLimit(key, 3, 60_000);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfter).toBeGreaterThan(0);

    clearRateLimit(key);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    clearRateLimit(key);
  });
});
