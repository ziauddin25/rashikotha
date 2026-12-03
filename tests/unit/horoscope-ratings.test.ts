import { describe, expect, it } from "vitest";
import { calculateSkyFactsBySign, DHAKA_OBSERVER } from "@/src/lib/astro";
import { calculateHoroscopeRatings } from "@/src/lib/horoscope/ratings";

describe("calculateHoroscopeRatings", () => {
  it("returns stable integer values from one code-calculated chart", () => {
    const facts = calculateSkyFactsBySign(
      new Date("2026-12-03T06:00:00Z"),
      DHAKA_OBSERVER,
    ).Scorpio;
    const ratings = calculateHoroscopeRatings(facts, "daily");
    expect(ratings).toEqual(calculateHoroscopeRatings(facts, "daily"));
    for (const value of Object.values(ratings)) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(5);
    }
  });
});
