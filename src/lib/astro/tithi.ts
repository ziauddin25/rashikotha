import { normalizeDegrees } from "./zodiac";
import type { TithiInfo } from "./types";

const TITHI_NAMES = [
  "Pratipada",
  "Dvitiya",
  "Tritiya",
  "Chaturthi",
  "Panchami",
  "Shashthi",
  "Saptami",
  "Ashtami",
  "Navami",
  "Dashami",
  "Ekadashi",
  "Dvadashi",
  "Trayodashi",
  "Chaturdashi",
  "Purnima",
  "Pratipada",
  "Dvitiya",
  "Tritiya",
  "Chaturthi",
  "Panchami",
  "Shashthi",
  "Saptami",
  "Ashtami",
  "Navami",
  "Dashami",
  "Ekadashi",
  "Dvadashi",
  "Trayodashi",
  "Chaturdashi",
  "Amavasya",
] as const;

export function calculateTithi(
  moonLongitude: number,
  sunLongitude: number,
): TithiInfo {
  const elongation = normalizeDegrees(moonLongitude - sunLongitude);
  const index = Math.floor(elongation / 12) + 1;

  return {
    index,
    name: TITHI_NAMES[index - 1],
    paksha: index <= 15 ? "Shukla" : "Krishna",
    elongation,
  };
}
