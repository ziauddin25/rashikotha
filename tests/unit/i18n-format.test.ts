import { describe, expect, it } from "vitest";
import { formatWeekday, localizeZodiacSign } from "@/src/lib/i18n-format";

describe("localized astrology labels", () => {
  it("localizes zodiac names with a safe fallback", () => {
    expect(localizeZodiacSign("Aries", "bn")).toBe("মেষ");
    expect(localizeZodiacSign("Aries", "hi")).toBe("मेष");
    expect(localizeZodiacSign("Unknown", "bn")).toBe("Unknown");
  });

  it("formats weekdays in the selected locale using Dhaka time", () => {
    const date = new Date("2026-12-03T06:00:00.000Z");
    expect(formatWeekday(date, "en")).toBe("Thursday");
    expect(formatWeekday(date, "bn")).toBe("বৃহস্পতিবার");
  });
});
