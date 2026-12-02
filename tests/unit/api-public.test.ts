import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { handlePublicApi } from "@/src/lib/api/public";

describe("public API routes", () => {
  it("serves the panjika collection route", async () => {
    const response = await handlePublicApi(
      new NextRequest("https://rashikotha.test/api/v1/panjika?date=2026-03-01"),
      ["panjika"],
      "bn",
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { date: "2026-03-01" },
      meta: { locale: "bn" },
    });
  });
});
