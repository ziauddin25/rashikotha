import type { ZodiacSignName } from "./types";

export const ZODIAC_SIGNS: readonly ZodiacSignName[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

export const ZODIAC_SIGNS_BN = [
  "মেষ",
  "বৃষ",
  "মিথুন",
  "কর্কট",
  "সিংহ",
  "কন্যা",
  "তুলা",
  "বৃশ্চিক",
  "ধনু",
  "মকর",
  "কুম্ভ",
  "মীন",
] as const;

export const ZODIAC_SIGNS_HI = [
  "मेष",
  "वृषभ",
  "मिथुन",
  "कर्क",
  "सिंह",
  "कन्या",
  "तुला",
  "वृश्चिक",
  "धनु",
  "मकर",
  "कुंभ",
  "मीन",
] as const;

export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

export function zodiacIndex(longitude: number): number {
  return Math.floor(normalizeDegrees(longitude) / 30);
}

export function zodiacSign(longitude: number): ZodiacSignName {
  return ZODIAC_SIGNS[zodiacIndex(longitude)];
}

export function degreeInSign(longitude: number): number {
  return normalizeDegrees(longitude) % 30;
}
