import { ZODIAC_SIGNS, zodiacIndex } from "./zodiac";
import type { ZodiacSignName } from "./types";

export function wholeSignHouses(
  referenceLongitude: number,
): Record<ZodiacSignName, number> {
  const firstHouseIndex = zodiacIndex(referenceLongitude);
  return Object.fromEntries(
    ZODIAC_SIGNS.map((sign, index) => [
      sign,
      ((index - firstHouseIndex + 12) % 12) + 1,
    ]),
  ) as Record<ZodiacSignName, number>;
}
