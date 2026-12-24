import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  getApiLocale,
  handleApiError,
  parseDateQuery,
} from "@/src/lib/api/http";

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

describe("API error responses", () => {
  it("maps database connection failures to 503 SERVICE_UNAVAILABLE", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Prisma.PrismaClientInitializationError(
      "Can't reach database server at `db.example:5432`",
      "P1001",
    );
    const response = handleApiError(error);
    expect(response.status).toBe(503);
    return response.json().then((body) => {
      expect(body).toMatchObject({
        success: false,
        error: { code: "SERVICE_UNAVAILABLE" },
      });
      expect(body.error.message).not.toBe("The request could not be completed.");
      spy.mockRestore();
    });
  });

  it("hides details of unexpected errors behind a generic 500", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError(new Error("secret internal detail"));
    expect(response.status).toBe(500);
    return response.json().then((body) => {
      expect(body).toMatchObject({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "The request could not be completed.",
        },
      });
      spy.mockRestore();
    });
  });
});

describe("handleApiError", () => {
  it("returns a 503 for database connection failures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const initError = new Prisma.PrismaClientInitializationError(
      "Can't reach database server",
      "test",
      "P1001",
    );
    const response = handleApiError(initError);
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
    vi.restoreAllMocks();
  });

  it("returns a 503 for known database request error codes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const knownError = new Prisma.PrismaClientKnownRequestError(
      "Can't reach database server",
      { code: "P1001", clientVersion: "test" },
    );
    const response = handleApiError(knownError);
    expect(response.status).toBe(503);
    vi.restoreAllMocks();
  });

  it("returns a generic 500 for other errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError(new Error("boom"));
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    vi.restoreAllMocks();
  });

  it("preserves ApiError status and code", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError(
      new ApiError("Nope", "FORBIDDEN", 403),
    );
    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe("FORBIDDEN");
    vi.restoreAllMocks();
  });
});
