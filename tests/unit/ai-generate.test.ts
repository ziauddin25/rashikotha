import { HoroscopePeriod, HoroscopeStatus } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { zodiacSigns } from "@/src/constants/signs";
import type { HoroscopeContent } from "@/src/lib/ai/schemas";

const mocks = vi.hoisted(() => ({
  findSigns: vi.fn(),
  findHoroscopes: vi.fn(),
  upsertHoroscope: vi.fn(),
  transaction: vi.fn(),
  generateHoroscope: vi.fn(),
  translateHoroscope: vi.fn(),
  getWriterModel: vi.fn(),
}));

vi.mock("@/src/lib/db", () => ({
  db: {
    sign: { findMany: mocks.findSigns },
    horoscope: {
      findMany: mocks.findHoroscopes,
      upsert: mocks.upsertHoroscope,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/src/lib/ai/writer", () => ({
  generateHoroscope: mocks.generateHoroscope,
  translateHoroscope: mocks.translateHoroscope,
}));

vi.mock("@/src/lib/ai/client", () => ({
  getWriterModel: mocks.getWriterModel,
}));

import { generateHoroscopesForDate } from "@/src/lib/ai/generate";

const validContent: HoroscopeContent = {
  summary:
    "আজকের আকাশ আপনাকে ধীরস্থিরভাবে নিজের অগ্রাধিকার সাজাতে সাহায্য করবে। মনোযোগী কথোপকথন থেকে একটি নতুন ভাবনা পেতে পারেন।",
  love: "প্রিয়জনের কথা মন দিয়ে শুনলে বোঝাপড়া আরও সহজ হবে।",
  career: "একটি কাজ শেষ করে পরের কাজে এগোলে অগ্রগতি স্পষ্ট থাকবে।",
  money: "ছোটখাটো খরচ লিখে রাখলে বাজেটের ভারসাম্য বজায় থাকবে।",
  health: "কাজের ফাঁকে একটু বিশ্রাম নিলে মনোযোগ ধরে রাখা সহজ হবে।",
  family: "পরিবারের সঙ্গে সময় ভাগ করে নিলে কাছের সম্পর্কগুলো উষ্ণ থাকবে।",
  luckyNumber: 8,
  luckyColorHex: "#0000ff",
  luckyDirection: "North",
  advice: [
    "Break a larger task into one clear next action.",
    "Make space for a thoughtful conversation today.",
    "Pause briefly before taking on another commitment.",
  ],
  caution: "Avoid rushing through a decision when you feel distracted.",
  luckyColor: "নীল",
  ratings: { love: 4, career: 4, money: 3, health: 4, family: 5 },
};

const signs = zodiacSigns.map((sign) => ({
  id: `sign-${sign.slug}`,
  slug: sign.slug,
  gem: sign.en,
}));

const date = "2026-12-04";
const storedDate = new Date(`${date}T00:00:00.000Z`);

function existingRows(locales: readonly ("bn" | "en" | "hi")[]) {
  return signs.flatMap((sign) =>
    locales.map((locale) => ({
      signId: sign.id,
      locale,
      period: HoroscopePeriod.daily,
      startDate: storedDate,
      status: HoroscopeStatus.published,
      summary: validContent.summary,
      love: validContent.love,
      career: validContent.career,
      money: validContent.money,
      health: validContent.health,
      family: validContent.family,
      luckyNumber: validContent.luckyNumber,
      luckyColor: validContent.luckyColor,
      luckyColorHex: validContent.luckyColorHex,
      luckyDirection: validContent.luckyDirection,
      advice: validContent.advice,
      caution: validContent.caution,
      ratings: validContent.ratings,
      content: {},
    })),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.findSigns.mockResolvedValue(signs);
  mocks.findHoroscopes.mockResolvedValue([]);
  mocks.upsertHoroscope.mockImplementation(async (args) => args.create);
  mocks.transaction.mockImplementation(async (operations: Promise<unknown>[]) =>
    Promise.all(operations),
  );
  mocks.getWriterModel.mockReturnValue("gemini-3.1-flash-lite");
  mocks.generateHoroscope.mockResolvedValue(validContent);
  mocks.translateHoroscope.mockResolvedValue(validContent);
});

describe("daily horoscope generation across all twelve signs", () => {
  it("writes validated localized records for all twelve signs on a Dhaka date", async () => {
    const result = await generateHoroscopesForDate(HoroscopePeriod.daily, date);

    expect(result).toEqual({
      period: HoroscopePeriod.daily,
      startDate: date,
      generated: 36,
      skipped: 0,
      failed: 0,
    });
    expect(mocks.generateHoroscope).toHaveBeenCalledTimes(12);
    expect(mocks.translateHoroscope).toHaveBeenCalledTimes(24);
    expect(mocks.upsertHoroscope).toHaveBeenCalledTimes(36);
    expect(mocks.transaction).toHaveBeenCalledTimes(12);
    const upsertCalls = mocks.upsertHoroscope.mock.calls as Array<
      [{ create: { signId: string } }]
    >;
    expect(new Set(upsertCalls.map(([call]) => call.create.signId)).size).toBe(
      12,
    );
    for (const [call] of mocks.upsertHoroscope.mock.calls) {
      expect(call.where.signId_period_startDate_locale.startDate).toEqual(
        storedDate,
      );
      expect(call.create.status).toBe(HoroscopeStatus.published);
      expect(call.create.model).toBe("gemini-3.1-flash-lite");
    }
  });

  it("generates only the requested locales for on-demand card rendering", async () => {
    const result = await generateHoroscopesForDate(
      HoroscopePeriod.daily,
      date,
      { locales: ["bn"] },
    );

    expect(result).toMatchObject({ generated: 12, skipped: 0, failed: 0 });
    expect(mocks.generateHoroscope).toHaveBeenCalledTimes(12);
    expect(mocks.translateHoroscope).not.toHaveBeenCalled();
    expect(mocks.upsertHoroscope).toHaveBeenCalledTimes(12);
    for (const [call] of mocks.upsertHoroscope.mock.calls) {
      expect(call.create.locale).toBe("bn");
    }
  });

  it("reuses published records and makes no Gemini calls when every sign exists", async () => {
    mocks.findHoroscopes.mockResolvedValue(existingRows(["bn", "en", "hi"]));

    const result = await generateHoroscopesForDate(HoroscopePeriod.daily, date);

    expect(result).toMatchObject({ generated: 0, skipped: 36, failed: 0 });
    expect(mocks.getWriterModel).not.toHaveBeenCalled();
    expect(mocks.generateHoroscope).not.toHaveBeenCalled();
    expect(mocks.translateHoroscope).not.toHaveBeenCalled();
    expect(mocks.upsertHoroscope).not.toHaveBeenCalled();
  });

  it("reuses an existing Bangla source when only translations are missing", async () => {
    mocks.findHoroscopes.mockResolvedValue(existingRows(["bn"]));

    const result = await generateHoroscopesForDate(HoroscopePeriod.daily, date);

    expect(result).toMatchObject({ generated: 24, skipped: 12, failed: 0 });
    expect(mocks.generateHoroscope).not.toHaveBeenCalled();
    expect(mocks.translateHoroscope).toHaveBeenCalledTimes(24);
    expect(mocks.upsertHoroscope).toHaveBeenCalledTimes(24);
  });

  it("regenerates published records only when force is requested", async () => {
    mocks.findHoroscopes.mockResolvedValue(existingRows(["bn", "en", "hi"]));

    const result = await generateHoroscopesForDate(
      HoroscopePeriod.daily,
      date,
      { force: true },
    );

    expect(result).toMatchObject({ generated: 36, skipped: 0, failed: 0 });
    expect(mocks.generateHoroscope).toHaveBeenCalledTimes(12);
    expect(mocks.translateHoroscope).toHaveBeenCalledTimes(24);
    expect(mocks.upsertHoroscope).toHaveBeenCalledTimes(36);
  });

  it("saves successful signs but does not save a sign whose AI response failed", async () => {
    mocks.generateHoroscope.mockImplementation(async (input) => {
      if (input.sign === "Aries") {
        throw new Error("Gemini returned invalid JSON for the structured response");
      }
      return validContent;
    });

    await expect(
      generateHoroscopesForDate(HoroscopePeriod.daily, date),
    ).rejects.toThrow("aries: Gemini returned invalid JSON");

    expect(mocks.upsertHoroscope).toHaveBeenCalledTimes(33);
    const savedSignIds = (
      mocks.upsertHoroscope.mock.calls as Array<[{ create: { signId: string } }]>
    ).map(([call]) => call.create.signId);
    expect(savedSignIds).not.toContain("sign-aries");
  });

  it("stops before any AI or database write when the sign catalog is incomplete", async () => {
    mocks.findSigns.mockResolvedValue(signs.slice(0, 11));

    await expect(
      generateHoroscopesForDate(HoroscopePeriod.daily, date),
    ).rejects.toThrow("twelve supported zodiac signs");
    expect(mocks.findHoroscopes).not.toHaveBeenCalled();
    expect(mocks.generateHoroscope).not.toHaveBeenCalled();
    expect(mocks.upsertHoroscope).not.toHaveBeenCalled();
  });
});
