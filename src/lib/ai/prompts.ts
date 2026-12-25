import type { AppLocale } from "@/src/lib/i18n-format";
import type { SkyFacts, ZodiacSignName } from "@/src/lib/astro";
import type { HoroscopePeriod } from "@prisma/client";

const localeNames: Record<AppLocale, string> = {
  bn: "native Bangla (বাংলা)",
  en: "natural English",
  hi: "native Hindi (हिन्दी)",
};

const localeInstructions: Record<AppLocale, string> = {
  bn: "Write original, fluent Bangla. Use warm, natural phrasing rather than translation-style Bangla.",
  en: "Write clear, warm, original English.",
  hi: "Write original, fluent Hindi in Devanagari. Avoid literal translation phrasing.",
};

export function horoscopeWriterPrompt(input: {
  sign: ZodiacSignName;
  period: HoroscopePeriod;
  date: string;
  locale: AppLocale;
  facts: SkyFacts;
  feedback?: string;
}): string {
  const periodGuidance =
    input.period === "weekly"
      ? "Add exactly seven daily entries in weekly.days, one for each date from the supplied period start Monday through Sunday. Every entry needs a localized short line and a mood rating from 1 to 5. Include the weekly field only; do not include monthly or yearly fields."
      : input.period === "monthly"
        ? "Add exactly four weekly summaries in monthly.weeks, plus 1-5 bestDates and 1-5 carefulDates that fall inside the supplied month. Include the monthly field only; do not include weekly or yearly fields."
        : input.period === "yearly"
          ? "Add exactly four quarterly summaries, 1-6 key months numbered 1 through 12, and exactly twelve monthRatings in calendar order. Include the yearly field only; do not include weekly or monthly fields."
          : "Do not include weekly, monthly, or yearly fields.";
  return [
    `Write an original ${input.period} horoscope for ${input.sign} for ${input.date} in ${localeNames[input.locale]}.`,
    localeInstructions[input.locale],
    "Use only the supplied sky facts as factual input. Do not invent, infer, or alter any planet position, sign, degree, tithi, nakshatra, or astronomical event. Do not claim a position unless it is present in the facts.",
    "Write an encouraging, practical reading: summary must be 2-3 sentences; each of love, career, money, health, and family must be 1-2 sentences.",
    "Also provide exactly three short, practical, low-stakes advice items and one gentle caution. These are reflective prompts, not professional advice. Select luckyDirection from North, South, East, West, Northeast, Northwest, Southeast, or Southwest.",
    periodGuidance,
    "Do not give medical, legal, or financial advice or certainty. Do not diagnose, promise outcomes, guarantee money, frighten the reader, or predict death, disaster, disease, or unavoidable misfortune. Keep health guidance general and low-stakes.",
    "Vary sentence openings from other horoscope entries. Lucky number must be an integer from 1 to 99. Include a valid six-digit hex value for luckyColorHex. Ratings are whole numbers from 1 to 5.",
    "The structured response must contain only the defined horoscope fields.",
    `Supplied sky facts: ${JSON.stringify(input.facts)}`,
    input.feedback ? `Revision feedback: ${input.feedback}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function horoscopeTranslatorPrompt(input: {
  source: import("./schemas").HoroscopeContent;
  targetLocale: "en" | "hi";
  feedback?: string;
}): string {
  const targetName = localeNames[input.targetLocale];
  return [
    `Translate and culturally adapt this Bangla horoscope into ${targetName}.`,
    localeInstructions[input.targetLocale],
    "Translate the reading, category text, advice, caution, lucky color name, and every period-specific text into the requested locale. Preserve all dates, lucky number, the lucky color meaning, luckyDirection, the number and order of weekly/monthly/yearly items, all mood values, all dates, all key-month numbers, and every rating. Keep luckyColorHex and luckyDirection exactly as supplied. Do not add, remove, or infer facts or predictions. Keep the result original and idiomatic, not word-for-word.",
    "Do not introduce medical, legal, or financial advice, certainty, diagnosis, guaranteed outcomes, fear, death, disease, or misfortune.",
    `Bangla source: ${JSON.stringify(input.source)}`,
    input.feedback ? `Revision feedback: ${input.feedback}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
