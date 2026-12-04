import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { zodiacSigns } from "@/src/constants/signs";
import { getZodiacImage } from "@/src/lib/horoscope/zodiac-images";

describe("zodiac image mapping", () => {
  it("maps all 12 zodiac signs to existing files in public/rashi-imgs", () => {
    for (const sign of zodiacSigns) {
      const asset = getZodiacImage(sign.slug);
      expect(asset).not.toBeNull();
      expect(asset?.src).toBe(`/rashi-imgs/${sign.slug}.webp`);
      const filePath = join(process.cwd(), "public", asset!.src);
      expect(existsSync(filePath)).toBe(true);
      expect(asset!.width).toBeGreaterThan(0);
      expect(asset!.height).toBeGreaterThan(0);
    }
  });

  it("returns null for an unknown zodiac slug", () => {
    expect(getZodiacImage("ophiuchus")).toBeNull();
  });
});
