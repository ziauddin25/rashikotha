import { normalizeDegrees } from "./zodiac";
import type { LunarMansion } from "./types";

export const NAKSHATRA_NAMES = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashirsha",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
] as const;

const NAKSHATRA_WIDTH = 360 / 27;

export function calculateNakshatra(moonLongitude: number): LunarMansion {
  const longitude = normalizeDegrees(moonLongitude);
  const index = Math.floor(longitude / NAKSHATRA_WIDTH);
  const withinNakshatra = longitude - index * NAKSHATRA_WIDTH;
  const pada = Math.floor(withinNakshatra / (NAKSHATRA_WIDTH / 4)) + 1;

  return { index: index + 1, name: NAKSHATRA_NAMES[index], pada };
}
