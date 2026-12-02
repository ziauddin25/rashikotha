import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiClientError, getApi, postApi } from "@/src/lib/api/client";

const responseSchema = z.object({ answer: z.number() });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser API client", () => {
  it("parses the response envelope and adds the selected language", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { answer: 42 },
          meta: { locale: "bn", generatedAt: "2026-12-03T00:00:00.000Z" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getApi("/api/v1/test", responseSchema, "bn")).resolves.toEqual(
      { answer: 42 },
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/test?lang=bn",
      expect.objectContaining({
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      }),
    );
  });

  it("surfaces API errors without returning fallback data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: "NOT_FOUND", message: "No horoscope is published." },
          }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(
      getApi("/api/v1/horoscope/daily/aries", responseSchema, "en"),
    ).rejects.toMatchObject({
      message: "No horoscope is published.",
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("sends POST bodies as JSON and rejects malformed success data", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, data: { answer: "not a number" } }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      postApi("/api/v1/test", responseSchema, "hi", { prompt: "hello" }),
    ).rejects.toBeInstanceOf(ApiClientError);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/test?lang=hi",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ prompt: "hello" }),
      }),
    );
  });
});
