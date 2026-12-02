import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { ApiError, getApiLocale, parseDateQuery } from "@/src/lib/api/http";

describe("API query validation", () => {
  it("defaults the API language to Bangla and accepts supported locales", () => {
    expect(
      getApiLocale(new NextRequest("https://rashikotha.test/api/v1/signs")),
    ).toBe("bn");
    expect(
      getApiLocale(
        new NextRequest("https://rashikotha.test/api/v1/signs?lang=hi"),
      ),
    ).toBe("hi");
  });

  it("rejects unsupported locales and invalid date formats", () => {
    expect(() =>
      getApiLocale(
        new NextRequest("https://rashikotha.test/api/v1/signs?lang=fr"),
      ),
    ).toThrowError(ApiError);
    expect(() =>
      parseDateQuery(
        new NextRequest("https://rashikotha.test/api/v1/panjika?date=2026-2-3"),
      ),
    ).toThrowError(ApiError);
  });

  it("accepts ISO calendar dates", () => {
    expect(
      parseDateQuery(
        new NextRequest(
          "https://rashikotha.test/api/v1/panjika?date=2026-02-03",
        ),
      ),
    ).toBe("2026-02-03");
  });
});
