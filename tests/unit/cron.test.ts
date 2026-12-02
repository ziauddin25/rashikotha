import { NextRequest } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { handleCronRequest } from "@/src/lib/ai/cron";

const originalCronSecret = process.env.CRON_SECRET;

afterEach(() => {
  if (originalCronSecret === undefined) {
    delete process.env.CRON_SECRET;
  } else {
    process.env.CRON_SECRET = originalCronSecret;
  }
});

describe("cron route authorization", () => {
  it("fails closed when no cron secret is configured", async () => {
    delete process.env.CRON_SECRET;
    const request = new NextRequest("http://localhost/api/cron/daily");

    const response = await handleCronRequest(request, "daily");

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: { code: "CRON_NOT_CONFIGURED" },
    });
  });

  it("rejects requests without the configured bearer secret", async () => {
    process.env.CRON_SECRET = "test-cron-secret";
    const request = new NextRequest("http://localhost/api/cron/daily");

    const response = await handleCronRequest(request, "daily");

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
  });
});
