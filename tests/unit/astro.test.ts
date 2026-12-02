import { describe, expect, it } from "vitest";
import { Observer } from "astronomy-engine";
import {
  bengaliCalendarDate,
  calculateBirthChart,
  calculateNakshatra,
  calculateRahuKal,
  calculateSkyFacts,
  calculateSkyFactsBySign,
  calculateSunriseSunset,
  calculateTithi,
  degreeInSign,
  lahiriAyanamsa,
  normalizeDegrees,
  wholeSignHouses,
  zodiacSign,
} from "@/src/lib/astro";

describe("zodiac and sidereal conversions", () => {
  it("normalizes longitudes and maps the 360-degree boundary", () => {
    expect(normalizeDegrees(-1)).toBe(359);
    expect(normalizeDegrees(721)).toBe(1);
    expect(zodiacSign(360)).toBe("Aries");
    expect(zodiacSign(29.999)).toBe("Aries");
    expect(zodiacSign(30)).toBe("Taurus");
    expect(degreeInSign(361)).toBe(1);
  });

  it("calculates a Lahiri ayanamsa near the published J2000 reference", () => {
    expect(lahiriAyanamsa(new Date("2000-01-01T12:00:00.000Z"))).toBeCloseTo(
      23.857092,
      4,
    );
    expect(
      lahiriAyanamsa(new Date("2024-01-01T00:00:00.000Z")),
    ).toBeGreaterThan(24);
  });

  it("numbers Kundli houses from the sidereal ascendant", () => {
    const chart = calculateBirthChart({
      dateOfBirth: "1990-04-14",
      timeOfBirth: "12:00",
      latitude: 23.8103,
      longitude: 90.4125,
      timeZone: "Asia/Dhaka",
    });
    expect(chart.houses[chart.ascendant.sign]).toBe(1);
    expect(Object.values(chart.houses).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
  });
});

describe("lunar calendar calculations", () => {
  it("uses 12-degree elongation boundaries for tithi and paksha", () => {
    expect(calculateTithi(0, 0)).toMatchObject({
      index: 1,
      name: "Pratipada",
      paksha: "Shukla",
    });
    expect(calculateTithi(180, 0)).toMatchObject({
      index: 16,
      name: "Pratipada",
      paksha: "Krishna",
    });
    expect(calculateTithi(359.99, 0)).toMatchObject({
      index: 30,
      name: "Amavasya",
      paksha: "Krishna",
    });
  });

  it("finds the nakshatra and pada, including the final longitude", () => {
    expect(calculateNakshatra(0)).toEqual({
      index: 1,
      name: "Ashwini",
      pada: 1,
    });
    expect(calculateNakshatra(359.999)).toMatchObject({
      index: 27,
      name: "Revati",
      pada: 4,
    });
  });

  it("maps each zodiac sign to exactly one whole-sign house", () => {
    const houses = wholeSignHouses(30);
    expect(houses.Taurus).toBe(1);
    expect(houses.Gemini).toBe(2);
    expect(houses.Aries).toBe(12);
    expect(Object.values(houses).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
  });
});

describe("Dhaka panjika calculations", () => {
  it("converts dates at the Bangla New Year boundary", () => {
    expect(bengaliCalendarDate(new Date("2024-04-13T17:59:59.999Z"))).toEqual({
      year: 1430,
      month: "Chaitra",
      day: 30,
    });
    expect(bengaliCalendarDate(new Date("2024-04-13T18:00:00.000Z"))).toEqual({
      year: 1431,
      month: "Boishakh",
      day: 1,
    });
  });

  it("calculates a weekday Rahu Kal segment from local daylight", () => {
    expect(
      calculateRahuKal(new Date("2024-01-07T06:00:00.000Z"), "06:00", "18:00"),
    ).toEqual({ start: "16:30", end: "18:00" });
    expect(calculateRahuKal(new Date(), null, "18:00")).toBeNull();
  });

  it("calculates sunrise and sunset for Dhaka", () => {
    const result = calculateSunriseSunset(new Date("2024-06-21T06:00:00.000Z"));
    expect(result.sunrise).toMatch(/^\d{2}:\d{2}$/);
    expect(result.sunset).toMatch(/^\d{2}:\d{2}$/);
    expect(result.sunrise!.localeCompare(result.sunset!)).toBeLessThan(0);
  });

  it("produces a complete deterministic sky facts record", () => {
    const date = new Date("2024-04-14T06:00:00.000Z");
    const facts = calculateSkyFacts(date);
    expect(facts.date).toBe("2024-04-14");
    expect(Object.keys(facts.planets)).toHaveLength(9);
    expect(facts.planets.Sun.tropicalLongitude).toBeGreaterThan(23);
    expect(facts.planets.Sun.tropicalLongitude).toBeLessThan(26);
    expect(facts.planets.Sun.siderealLongitude).toBeLessThan(3);
    expect(facts.planets.Ketu.siderealLongitude).toBeCloseTo(
      (facts.planets.Rahu.siderealLongitude + 180) % 360,
      8,
    );
    expect(facts.tithi.index).toBeGreaterThanOrEqual(1);
    expect(facts.tithi.index).toBeLessThanOrEqual(30);
    expect(facts.nakshatra.pada).toBeGreaterThanOrEqual(1);
    expect(facts.nakshatra.pada).toBeLessThanOrEqual(4);
    expect(facts.moonPhase.illumination).toBeGreaterThanOrEqual(0);
    expect(facts.moonPhase.illumination).toBeLessThanOrEqual(1);
    expect(Object.values(facts.houses).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
    expect(facts.panjika.sunrise).not.toBeNull();
    expect(facts.panjika.rahuKal).not.toBeNull();
  });

  it("accepts an explicit observer for sunrise calculations", () => {
    const observer = new Observer(40.7128, -74.006, 10);
    const result = calculateSunriseSunset(
      new Date("2024-06-21T12:00:00.000Z"),
      observer,
      "America/New_York",
    );
    expect(result.sunrise).toBe("05:25");
    expect(result.sunset).toBe("20:30");
  });

  it("provides sky facts with a Whole Sign house map for all twelve signs", () => {
    const factsBySign = calculateSkyFactsBySign(
      new Date("2024-04-14T06:00:00.000Z"),
    );
    expect(Object.keys(factsBySign)).toHaveLength(12);
    expect(factsBySign.Aries.houses.Aries).toBe(1);
    expect(factsBySign.Taurus.houses.Taurus).toBe(1);
    expect(factsBySign.Taurus.houses.Aries).toBe(12);
    expect(factsBySign.Aries.planets).toEqual(factsBySign.Taurus.planets);
  });
});
