import { describe, expect, it, vi, beforeEach } from "vitest";
import { zodiacSigns } from "@/src/constants/signs";

const upsert = vi.fn();
const transaction = vi.fn((ops: Promise<unknown>[]) => Promise.all(ops));
const horoscopeFindMany = vi.fn();
const signFindMany = vi.fn();
const signFindUnique = vi.fn();
const horoscopeFindUnique = vi.fn();
const horoscopeUpdate = vi.fn();
const auditCreate = vi.fn();
const del = vi.fn();

vi.mock("@/src/lib/db", () => ({
  db: {
    sign: {
      findMany: (...a: unknown[]) => signFindMany(...a),
      findUnique: (...a: unknown[]) => signFindUnique(...a),
    },
    horoscope: {
      findMany: (...a: unknown[]) => horoscopeFindMany(...a),
      findUnique: (...a: unknown[]) => horoscopeFindUnique(...a),
      update: (...a: unknown[]) => horoscopeUpdate(...a),
      upsert: (...a: unknown[]) => upsert(...a),
    },
    generationLog: { create: vi.fn().mockResolvedValue({}) },
    adminAuditLog: { create: (...a: unknown[]) => auditCreate(...a) },
    $transaction: (...a: unknown[]) => transaction(a[0] as Promise<unknown>[]),
  },
}));

vi.mock("@/src/lib/api/redis", () => ({
  getRedis: () => ({ del: (...a: unknown[]) => del(...a) }),
  getCached: (_key: string, _ttl: number, loader: () => Promise<unknown>) =>
    loader(),
}));

const generateHoroscope = vi.fn();
const translateHoroscope = vi.fn();
vi.mock("@/src/lib/ai/writer", () => ({
  generateHoroscope: (...a: unknown[]) => generateHoroscope(...a),
  translateHoroscope: (...a: unknown[]) => translateHoroscope(...a),
}));
vi.mock("@/src/lib/ai/client", () => ({
  getWriterModel: () => "test-model",
}));

const invalidateRecord = vi.fn();
vi.mock("@/src/lib/admin/cache", () => ({
  invalidateHoroscopeRecord: (...a: unknown[]) => invalidateRecord(...a),
  invalidateHoroscopeDate: vi.fn(),
}));

import { generateHoroscopesForDate } from "@/src/lib/ai/generate";
import { setHoroscopeStatus, updateHoroscope } from "@/src/lib/admin/horoscopes";
import { generationRunSchema } from "@/src/lib/admin/generation";
import { getHoroscopeData } from "@/src/lib/horoscope/service";

const START = "2026-01-05";
const ARIES_ID = "sign-aries";
const TAURUS_ID = "sign-taurus";

function fakeContent() {
  return {
    summary: "A sufficiently long summary for testing purposes only.",
    love: "Love section long enough for tests.",
    career: "Career section long enough for tests.",
    money: "Money section long enough for tests.",
    health: "Health section long enough for tests.",
    family: "Family section long enough for tests.",
    luckyNumber: 7,
    luckyColor: "Gold",
    luckyColorHex: "#b08d57",
    luckyDirection: "North",
    advice: ["First advice line.", "Second advice line.", "Third advice line."],
    caution: "A caution note long enough.",
  };
}

function heldRow() {
  return {
    signId: ARIES_ID,
    period: "daily",
    locale: "bn",
    status: "draft",
    heldAt: new Date("2026-01-04T00:00:00Z"),
    content: {},
  };
}

function plainDraftRow() {
  return {
    signId: TAURUS_ID,
    period: "daily",
    locale: "bn",
    status: "draft",
    heldAt: null,
    content: {},
  };
}

function upsertedKeys() {
  return upsert.mock.calls.map(
    (call) => call[0].where.signId_period_startDate_locale,
  );
}

describe("held horoscope records", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signFindMany.mockResolvedValue(
      zodiacSigns.map((sign) => ({
        id: `sign-${sign.slug}`,
        slug: sign.slug,
        gem: "Ruby",
      })),
    );
    generateHoroscope.mockResolvedValue(fakeContent());
    translateHoroscope.mockResolvedValue(fakeContent());
    upsert.mockResolvedValue({});
    horoscopeFindMany.mockResolvedValue([heldRow(), plainDraftRow()]);
  });

  it("normal generation never rewrites a held record", async () => {
    const result = await generateHoroscopesForDate("daily", START);
    const keys = upsertedKeys();
    expect(keys).toHaveLength(35);
    expect(
      keys.some((k) => k.signId === ARIES_ID && k.locale === "bn"),
    ).toBe(false);
    // A plain draft (no hold) is still regenerated.
    expect(
      keys.some((k) => k.signId === TAURUS_ID && k.locale === "bn"),
    ).toBe(true);
    expect(result.generated).toBe(35);
  });

  it("force generation never rewrites a held record", async () => {
    const result = await generateHoroscopesForDate("daily", START, {
      force: true,
    });
    const keys = upsertedKeys();
    expect(keys).toHaveLength(35);
    expect(
      keys.some((k) => k.signId === ARIES_ID && k.locale === "bn"),
    ).toBe(false);
    expect(result.generated).toBe(35);
  });

  it("upsert update clears heldAt defensively", async () => {
    await generateHoroscopesForDate("daily", START);
    const update = upsert.mock.calls[0][0].update;
    expect(update.heldAt).toBeNull();
    expect(update.status).toBe("published");
  });
});

describe("admin status transitions", () => {
  const admin = { id: "admin-1", email: "o@e.com", name: null, locale: "en" as const };

  beforeEach(() => {
    vi.clearAllMocks();
    horoscopeUpdate.mockImplementation(async ({ data }) => ({
      id: "h1",
      period: "daily",
      locale: "bn",
      startDate: new Date("2026-01-05T00:00:00Z"),
      status: data.status,
      updatedAt: new Date(),
    }));
    auditCreate.mockResolvedValue({});
  });

  it("unpublish sets draft + heldAt and audits", async () => {
    horoscopeFindUnique.mockResolvedValue({
      id: "h1",
      status: "published",
      heldAt: null,
      period: "daily",
      locale: "bn",
      startDate: new Date("2026-01-05T00:00:00Z"),
      sign: { slug: "aries" },
    });
    const result = await setHoroscopeStatus(admin, "h1", "unpublish");
    expect(result.unchanged).toBe(false);
    const data = horoscopeUpdate.mock.calls[0][0].data;
    expect(data.status).toBe("draft");
    expect(data.heldAt).toBeInstanceOf(Date);
    expect(invalidateRecord).toHaveBeenCalled();
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "horoscope.unpublish" }),
    });
  });

  it("publish clears heldAt and audits", async () => {
    horoscopeFindUnique.mockResolvedValue({
      id: "h1",
      status: "draft",
      heldAt: new Date(),
      period: "daily",
      locale: "bn",
      startDate: new Date("2026-01-05T00:00:00Z"),
      sign: { slug: "aries" },
    });
    const result = await setHoroscopeStatus(admin, "h1", "publish");
    expect(result.unchanged).toBe(false);
    const data = horoscopeUpdate.mock.calls[0][0].data;
    expect(data.status).toBe("published");
    expect(data.heldAt).toBeNull();
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "horoscope.publish" }),
    });
  });

  it("repeated unpublish is a no-op", async () => {
    const held = new Date();
    horoscopeFindUnique.mockResolvedValue({
      id: "h1",
      status: "draft",
      heldAt: held,
      period: "daily",
      locale: "bn",
      startDate: new Date("2026-01-05T00:00:00Z"),
      sign: { slug: "aries" },
    });
    const result = await setHoroscopeStatus(admin, "h1", "unpublish");
    expect(result.unchanged).toBe(true);
    expect(horoscopeUpdate).not.toHaveBeenCalled();
  });

  it("updateHoroscope writes validated period content", async () => {
    horoscopeFindUnique.mockResolvedValue({
      id: "h1",
      sign: { slug: "aries" },
    });
    horoscopeUpdate.mockResolvedValue({
      id: "h1",
      period: "weekly",
      locale: "en",
      startDate: new Date("2026-01-05T00:00:00Z"),
      updatedAt: new Date(),
    });
    await updateHoroscope(admin, "h1", {
      content: { weekly: { days: [] } },
    } as never);
    expect(horoscopeUpdate.mock.calls[0][0].data.content).toEqual({
      weekly: { days: [] },
    });
  });
});

describe("generation run date anchors", () => {
  it("accepts period-appropriate start dates", () => {
    expect(
      generationRunSchema.safeParse({ period: "weekly", startDate: "2026-01-05" }).success,
    ).toBe(true);
    expect(
      generationRunSchema.safeParse({ period: "monthly", startDate: "2026-02-01" }).success,
    ).toBe(true);
    expect(
      generationRunSchema.safeParse({ period: "yearly", startDate: "2026-04-14" }).success,
    ).toBe(true);
    expect(
      generationRunSchema.safeParse({ period: "daily", startDate: "2026-01-06" }).success,
    ).toBe(true);
  });

  it("rejects mismatched start dates", () => {
    expect(
      generationRunSchema.safeParse({ period: "weekly", startDate: "2026-01-06" }).success,
    ).toBe(false);
    expect(
      generationRunSchema.safeParse({ period: "monthly", startDate: "2026-02-15" }).success,
    ).toBe(false);
    expect(
      generationRunSchema.safeParse({ period: "yearly", startDate: "2026-06-01" }).success,
    ).toBe(false);
  });
});

describe("public surface", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("public horoscope page returns null for held/draft rows", async () => {
    horoscopeFindUnique.mockResolvedValue({
      id: "h1",
      status: "draft",
      heldAt: new Date(),
      summary: "x",
    });
    signFindUnique.mockResolvedValue({
      id: "sign-aries",
      slug: "aries",
      symbol: "♈",
      element: "Fire",
      ruler: "Mars",
      gem: "Ruby",
      translations: [{ locale: "bn", name: "মেষ", dates: "Apr 14–May 14" }],
    });
    const result = await getHoroscopeData({
      locale: "bn",
      period: "daily",
      slug: "aries",
    });
    expect(result).toBeNull();
  });

  it("cache invalidation deletes record, list, and daily rollup keys", async () => {
    const actual = await vi.importActual<
      typeof import("@/src/lib/admin/cache")
    >("@/src/lib/admin/cache");
    await actual.invalidateHoroscopeRecord({
      period: "daily",
      startDate: "2026-01-05",
      locale: "bn",
      slug: "aries",
    });
    expect(del).toHaveBeenCalledTimes(1);
    const keys = del.mock.calls[0];
    expect(keys).toEqual(
      expect.arrayContaining([
        "hs:daily:aries:2026-01-05:bn",
        "hs:list:daily:2026-01-05:bn",
        "v1:bn:horoscope:today:2026-01-05",
        "v1:bn:lucky:2026-01-05",
      ]),
    );
  });
});
