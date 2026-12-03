import { HoroscopePeriod, HoroscopeStatus, Prisma } from "@prisma/client";
import { zodiacSigns } from "@/src/constants/signs";
import {
  calculateSkyFactsBySign,
  DHAKA_OBSERVER,
  type SkyFacts,
  type ZodiacSignName,
} from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import { generateHoroscope, translateHoroscope } from "./writer";
import { getWriterModel } from "./client";
import type { HoroscopeContent } from "./schemas";
import { calculateHoroscopeRatings } from "@/src/lib/horoscope/ratings";

const localeOrder = ["bn", "en", "hi"] as const satisfies readonly AppLocale[];
const zodiacNameBySlug: Record<string, ZodiacSignName> = {
  aries: "Aries",
  taurus: "Taurus",
  gemini: "Gemini",
  cancer: "Cancer",
  leo: "Leo",
  virgo: "Virgo",
  libra: "Libra",
  scorpio: "Scorpio",
  sagittarius: "Sagittarius",
  capricorn: "Capricorn",
  aquarius: "Aquarius",
  pisces: "Pisces",
};

function buildStoredContent(
  signGem: string,
  content: HoroscopeContent,
  ratings: ReturnType<typeof calculateHoroscopeRatings>,
): Prisma.InputJsonObject {
  const luckyDays = content.weekly
    ? content.weekly.days.filter((day) => day.mood >= 4).map((day) => day.date)
    : content.monthly
      ? content.monthly.bestDates
      : content.yearly
        ? content.yearly.keyMonths.map((item) => String(item.month))
        : [];
  return {
    reading: [
      content.summary,
      content.love,
      content.career,
      content.money,
      content.health,
      content.family,
    ].join(" "),
    ratings: {
      money: ratings.money,
      family: ratings.family,
      relationship: ratings.love,
      career: ratings.career,
      health: ratings.health,
    },
    lucky: {
      number: content.luckyNumber,
      color: { name: content.luckyColor, hex: content.luckyColorHex },
      direction: content.luckyDirection,
      gem: signGem,
      days: luckyDays,
    },
    remedies: content.advice,
    caution: content.caution,
    ...(content.weekly ? { weekly: content.weekly } : {}),
    ...(content.monthly ? { monthly: content.monthly } : {}),
    ...(content.yearly ? { yearly: content.yearly } : {}),
  } as Prisma.InputJsonObject;
}

function isDateString(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()) &&
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value
  );
}

export async function generateHoroscopesForDate(
  period: HoroscopePeriod,
  startDate: string,
): Promise<{ period: HoroscopePeriod; startDate: string; generated: number }> {
  if (!isDateString(startDate)) {
    throw new RangeError("startDate must be a valid YYYY-MM-DD date");
  }
  const writerModel = getWriterModel();

  const signs = await db.sign.findMany({ orderBy: { slug: "asc" } });
  if (
    signs.length !== zodiacSigns.length ||
    signs.some((sign) => !zodiacNameBySlug[sign.slug])
  ) {
    throw new Error(
      "Database must be seeded with all twelve supported zodiac signs before generation",
    );
  }

  const astronomyDate = new Date(`${startDate}T06:00:00.000Z`);
  const factsBySign = calculateSkyFactsBySign(astronomyDate, DHAKA_OBSERVER);
  const previousByLocale: Record<AppLocale, HoroscopeContent[]> = {
    bn: [],
    en: [],
    hi: [],
  };
  let generated = 0;

  for (let offset = 0; offset < signs.length; offset += 3) {
    const batch = signs.slice(offset, offset + 3);
    const results = await Promise.all(
      batch.map(async (sign) => {
        const zodiacName = zodiacNameBySlug[sign.slug];
        const facts: SkyFacts = factsBySign[zodiacName];
        const bangla = await generateHoroscope(
          {
            sign: zodiacName,
            period,
            date: startDate,
            locale: "bn",
            facts,
          },
          { previousContent: previousByLocale.bn },
        );
        const english = await translateHoroscope(bangla, "en", {
          previousContent: previousByLocale.en,
        });
        const hindi = await translateHoroscope(bangla, "hi", {
          previousContent: previousByLocale.hi,
        });

        return { sign, contents: { bn: bangla, en: english, hi: hindi } };
      }),
    );

    for (const result of results) {
      const facts = factsBySign[zodiacNameBySlug[result.sign.slug]];
      const ratings = calculateHoroscopeRatings(facts, period);
      for (const locale of localeOrder) {
        const content = result.contents[locale];
        previousByLocale[locale].push(content);
        await db.horoscope.upsert({
          where: {
            signId_period_startDate_locale: {
              signId: result.sign.id,
              period,
              startDate: new Date(`${startDate}T00:00:00.000Z`),
              locale,
            },
          },
          update: {
            summary: content.summary,
            love: content.love,
            career: content.career,
            money: content.money,
            health: content.health,
            family: content.family,
            luckyNumber: content.luckyNumber,
            luckyColor: content.luckyColor,
            luckyColorHex: content.luckyColorHex,
            luckyDirection: content.luckyDirection,
            advice: content.advice,
            caution: content.caution,
            ratings: { ...ratings },
            content: buildStoredContent(result.sign.gem, content, ratings),
            status: HoroscopeStatus.published,
            model: writerModel,
          },
          create: {
            signId: result.sign.id,
            period,
            startDate: new Date(`${startDate}T00:00:00.000Z`),
            locale,
            summary: content.summary,
            love: content.love,
            career: content.career,
            money: content.money,
            health: content.health,
            family: content.family,
            luckyNumber: content.luckyNumber,
            luckyColor: content.luckyColor,
            luckyColorHex: content.luckyColorHex,
            luckyDirection: content.luckyDirection,
            advice: content.advice,
            caution: content.caution,
            ratings: { ...ratings },
            content: buildStoredContent(result.sign.gem, content, ratings),
            status: HoroscopeStatus.published,
            model: writerModel,
          },
        });
        generated++;
      }
    }
  }

  return { period, startDate, generated };
}

export function getPeriodStartDate(
  period: HoroscopePeriod,
  date: Date,
): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(date)
    .reduce<Record<string, string>>((result, part) => {
      result[part.type] = part.value;
      return result;
    }, {});
  const year = Number(day.year);
  const month = Number(day.month);
  const dayOfMonth = Number(day.day);

  if (period === HoroscopePeriod.daily) {
    return `${day.year}-${day.month}-${day.day}`;
  }
  if (period === HoroscopePeriod.weekly) {
    const localDate = new Date(Date.UTC(year, month - 1, dayOfMonth));
    const daysSinceMonday = (localDate.getUTCDay() + 6) % 7;
    localDate.setUTCDate(localDate.getUTCDate() - daysSinceMonday);
    return localDate.toISOString().slice(0, 10);
  }
  if (period === HoroscopePeriod.monthly) {
    return `${day.year}-${day.month}-01`;
  }
  if (month === 4 && dayOfMonth === 14) {
    return `${day.year}-04-14`;
  }
  return `${day.year}-01-01`;
}
