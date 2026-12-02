import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { authenticateApiKey, hashApiKey } from "@/src/lib/api/rate-limit";
import { ApiError } from "@/src/lib/api/http";

describe("API key validation", () => {
  it("hashes API keys deterministically without retaining the raw key", () => {
    const first = hashApiKey("rashi_live_test_key");
    expect(first).toHaveLength(64);
    expect(first).toBe(hashApiKey("rashi_live_test_key"));
    expect(first).not.toContain("rashi_live_test_key");
  });

  it("rejects malformed keys before querying the database", async () => {
    const request = new NextRequest("https://rashikotha.test/api/v1/signs", {
      headers: { "x-api-key": "not-a-rashikotha-key" },
    });
    await expect(authenticateApiKey(request)).rejects.toMatchObject({
      code: "INVALID_API_KEY",
      status: 401,
    } satisfies Partial<ApiError>);
  });
});
