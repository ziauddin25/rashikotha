import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  calculateBirthChart: vi.fn(),
  chartCreate: vi.fn(),
  chartDeleteMany: vi.fn(),
  chartFindMany: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  signFindUnique: vi.fn(),
}));

vi.mock("@/src/lib/astro", () => ({
  calculateBirthChart: mocks.calculateBirthChart,
}));

vi.mock("@/src/lib/db", () => ({
  db: {
    chart: {
      create: mocks.chartCreate,
      deleteMany: mocks.chartDeleteMany,
      findMany: mocks.chartFindMany,
    },
    sign: { findUnique: mocks.signFindUnique },
  },
}));

vi.mock("@/src/lib/api/auth", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

import {
  createSavedChart,
  deleteSavedChart,
  listSavedCharts,
} from "@/src/lib/api/charts";

const owner = {
  id: "user-1",
  email: "reader@example.com",
  name: null,
  locale: "en",
};
const chartResult = {
  birthTimeUtc: "2000-01-01T06:00:00.000Z",
  ascendant: {
    tropicalLongitude: 1,
    siderealLongitude: 2,
    sign: "aries",
    degreeInSign: 2,
  },
  moonSign: "taurus",
  planets: {},
  houses: {},
  tithi: { index: 1, name: "Pratipada", paksha: "Shukla" },
  nakshatra: { index: 1, name: "Ashwini", pada: 1 },
};

beforeEach(() => {
  vi.resetAllMocks();
  process.env.AUTH_SECRET = "test-auth-secret-with-at-least-32-characters";
  mocks.getAuthenticatedUser.mockResolvedValue(owner);
  mocks.calculateBirthChart.mockReturnValue(chartResult);
});

describe("saved birth chart routes", () => {
  it("encrypts birth details and omits them from the saved chart record", async () => {
    const createdAt = new Date("2026-12-03T00:00:00.000Z");
    mocks.signFindUnique.mockResolvedValue({ id: "sign-taurus" });
    mocks.chartCreate.mockImplementation(async ({ data }) => ({
      id: "chart-1",
      name: data.name,
      createdAt,
      sign: { slug: "taurus" },
    }));

    const response = await createSavedChart(
      new NextRequest("https://rashikotha.test/api/v1/account/charts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          dob: "2000-01-01",
          tob: "12:00",
          lat: 23.8,
          lng: 90.4,
          tz: "Asia/Dhaka",
          name: "My chart",
        }),
      }),
      "en",
    );

    const [{ data }] = mocks.chartCreate.mock.calls[0];
    expect(data).toMatchObject({
      userId: owner.id,
      name: "My chart",
      dob: null,
      tob: null,
      latitude: null,
      longitude: null,
      timezone: null,
      signId: "sign-taurus",
      chartData: {
        moonSign: "taurus",
        ascendant: chartResult.ascendant,
      },
    });
    expect(data.chartData).not.toHaveProperty("birthTimeUtc");
    expect(data.birthEncrypted).toBeInstanceOf(Uint8Array);
    expect(data.birthEncrypted[0]).toBe(1);
    expect(
      Buffer.from(data.birthEncrypted).includes(Buffer.from("2000-01-01")),
    ).toBe(false);
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      success: true,
      data: {
        chart: {
          id: "chart-1",
          name: "My chart",
          sign: "taurus",
          createdAt: createdAt.toISOString(),
        },
      },
    });
  });

  it("lists only chart summaries belonging to the signed-in user", async () => {
    const createdAt = new Date("2026-12-03T00:00:00.000Z");
    mocks.chartFindMany.mockResolvedValue([
      {
        id: "chart-1",
        name: null,
        createdAt,
        sign: { slug: "taurus" },
      },
    ]);

    const response = await listSavedCharts(
      new NextRequest("https://rashikotha.test/api/v1/account/charts"),
      "en",
    );

    expect(mocks.chartFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: owner.id },
        select: {
          id: true,
          name: true,
          createdAt: true,
          sign: { select: { slug: true } },
        },
      }),
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      success: true,
      data: {
        charts: [
          {
            id: "chart-1",
            name: null,
            sign: "taurus",
            createdAt: createdAt.toISOString(),
          },
        ],
      },
    });
  });

  it("deletes only charts owned by the current user", async () => {
    mocks.chartDeleteMany.mockResolvedValue({ count: 1 });

    const response = await deleteSavedChart(
      new NextRequest("https://rashikotha.test/api/v1/account/charts/chart-1", {
        method: "DELETE",
      }),
      "chart-1",
      "en",
    );

    expect(mocks.chartDeleteMany).toHaveBeenCalledWith({
      where: { id: "chart-1", userId: owner.id },
    });
    expect(await response.json()).toMatchObject({
      success: true,
      data: { deleted: true },
    });
  });

  it("returns not found when a chart is not owned by the current user", async () => {
    mocks.chartDeleteMany.mockResolvedValue({ count: 0 });

    await expect(
      deleteSavedChart(
        new NextRequest(
          "https://rashikotha.test/api/v1/account/charts/other-user",
          { method: "DELETE" },
        ),
        "other-user",
        "en",
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });

  it("rejects future birth dates without calculating or saving a chart", async () => {
    await expect(
      createSavedChart(
        new NextRequest("https://rashikotha.test/api/v1/account/charts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            dob: "2099-01-01",
            tob: "12:00",
            lat: 23.8,
            lng: 90.4,
            tz: "Asia/Dhaka",
          }),
        }),
        "en",
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
    expect(mocks.calculateBirthChart).not.toHaveBeenCalled();
    expect(mocks.chartCreate).not.toHaveBeenCalled();
  });
});
