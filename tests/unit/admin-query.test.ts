import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/src/lib/admin/login", () => ({ adminLogin: vi.fn() }));
vi.mock("@/src/lib/admin/auth", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/src/lib/admin/overview", () => ({ getAdminOverview: vi.fn() }));
vi.mock("@/src/lib/admin/horoscopes", () => ({
  getHoroscopeDetail: vi.fn(),
  horoscopeEditSchema: {},
  horoscopeListQuerySchema: {},
  horoscopeStatusActionSchema: {},
  listHoroscopes: vi.fn(),
  setHoroscopeStatus: vi.fn(),
  updateHoroscope: vi.fn(),
}));
vi.mock("@/src/lib/admin/generation", () => ({
  generationConfig: vi.fn(),
  generationLogsQuerySchema: {},
  generationRunSchema: {},
  listGenerationLogs: vi.fn(),
  runGeneration: vi.fn(),
}));
vi.mock("@/src/lib/admin/panjika", () => ({ getPanjikaOrThrow: vi.fn() }));
vi.mock("@/src/lib/admin/health", () => ({ runHealthChecks: vi.fn() }));
vi.mock("@/src/lib/admin/activity", () => ({
  activityQuerySchema: {},
  listActivity: vi.fn(),
}));
vi.mock("@/src/lib/admin/users", () => ({
  getUserDetail: vi.fn(),
  getUserStats: vi.fn(),
  listUsers: vi.fn(),
  setUserDeleted: vi.fn(),
  userActionSchema: {},
  userListQuerySchema: {},
}));
vi.mock("@/src/lib/admin/analytics", () => ({
  analyticsRangeSchema: {},
  analyticsStatus: vi.fn(),
  getAnalyticsBreakdowns: vi.fn(),
  getAnalyticsOverview: vi.fn(),
  getAnalyticsPages: vi.fn(),
}));

import { queryObject } from "@/app/api/admin/[...path]/route";

describe("admin query params", () => {
  it("strips the client-appended lang param", () => {
    const request = new NextRequest(
      "http://localhost/api/admin/users?q=test&lang=en&page=2",
    );
    expect(queryObject(request)).toEqual({ q: "test", page: "2" });
  });

  it("keeps legitimate filters", () => {
    const request = new NextRequest(
      "http://localhost/api/admin/horoscopes?period=daily&locale=bn&status=published&lang=en",
    );
    expect(queryObject(request)).toEqual({
      period: "daily",
      locale: "bn",
      status: "published",
    });
  });
});
