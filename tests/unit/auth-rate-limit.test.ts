import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/src/lib/api/redis", () => ({ getRedis: () => null }));

import { enforceAuthRateLimit } from "@/src/lib/api/rate-limit";

function request(ip: string) {
  return new NextRequest("https://rashikotha.test/api/v1/account/login", {
    headers: { "x-real-ip": ip },
  });
}

describe("account auth rate limits", () => {
  it("limits repeated resend attempts for the same account", async () => {
    const ip = "203.0.113.77";
    const identifier = "rate-limit-test@example.com";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(
        enforceAuthRateLimit(request(ip), "resendVerification", identifier),
      ).resolves.toBeUndefined();
    }

    await expect(
      enforceAuthRateLimit(request(ip), "resendVerification", identifier),
    ).rejects.toMatchObject({ code: "RATE_LIMITED", status: 429 });
  });
});
