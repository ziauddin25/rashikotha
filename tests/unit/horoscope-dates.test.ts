import { describe, expect, it } from "vitest";
import {
  addDateDays,
  buildHoroscopeNavigation,
  getDhakaDateKey,
  resolveHoroscopeDateRange,
} from "@/src/lib/horoscope/dates";

const beforeDhakaMidnight = new Date("2026-12-02T17:59:59.000Z");
const afterDhakaMidnight = new Date("2026-12-02T18:00:00.000Z");

describe("horoscope date ranges in Dhaka time", () => {
  it("changes the day at midnight in Asia/Dhaka", () => {
    expect(getDhakaDateKey(beforeDhakaMidnight)).toBe("2026-12-02");
    expect(getDhakaDateKey(afterDhakaMidnight)).toBe("2026-12-03");
  });

  it("resolves daily aliases and enforces the 30-day past and 7-day future window", () => {
    expect(
      resolveHoroscopeDateRange("daily", "yesterday", afterDhakaMidnight).start,
    ).toBe("2026-12-02");
    expect(
      resolveHoroscopeDateRange("daily", "tomorrow", afterDhakaMidnight).start,
    ).toBe("2026-12-04");
    expect(
      resolveHoroscopeDateRange("daily", "2026-11-03", afterDhakaMidnight)
        .start,
    ).toBe("2026-11-03");
    expect(() =>
      resolveHoroscopeDateRange("daily", "2026-11-02", afterDhakaMidnight),
    ).toThrow(RangeError);
    expect(() =>
      resolveHoroscopeDateRange("daily", "2026-12-11", afterDhakaMidnight),
    ).toThrow(RangeError);
  });

  it("resolves Monday-to-Sunday weeks and rejects a non-Monday start", () => {
    expect(
      resolveHoroscopeDateRange("weekly", "current", afterDhakaMidnight),
    ).toMatchObject({
      start: "2026-11-30",
      end: "2026-12-06",
    });
    expect(() =>
      resolveHoroscopeDateRange("weekly", "2026-12-01", afterDhakaMidnight),
    ).toThrow(RangeError);
  });

  it("handles month and year boundaries", () => {
    expect(
      resolveHoroscopeDateRange("monthly", "2027-02", afterDhakaMidnight),
    ).toMatchObject({
      start: "2027-02-01",
      end: "2027-02-28",
    });
    expect(
      resolveHoroscopeDateRange("yearly", "2028", afterDhakaMidnight),
    ).toMatchObject({
      start: "2028-01-01",
      end: "2028-12-31",
    });
    expect(addDateDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("horoscope route navigation", () => {
  it("keeps the sign and selected period for adjacent and other-sign routes", () => {
    const range = resolveHoroscopeDateRange(
      "daily",
      "tomorrow",
      afterDhakaMidnight,
    );
    const navigation = buildHoroscopeNavigation("daily", "scorpio", range);
    expect(navigation.periods.tomorrow).toBe("/daily/scorpio/tomorrow");
    expect(navigation.prev.url).toBe("/daily/scorpio");
    expect(navigation.otherSign("aries")).toBe("/daily/aries/tomorrow");
  });
});
