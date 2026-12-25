import {
  HoroscopePeriod,
  HoroscopeStatus,
  Prisma,
  type Horoscope,
} from "@prisma/client";
import { zodiacSigns } from "@/src/constants/signs";
import {
  calculateSkyFactsBySign,
  DHAKA_OBSERVER,
  type SkyFacts,
  type ZodiacSignName,
} from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import {
  generateHoroscope,
  translateHoroscope,
  type GenerationLogger,
} from "./writer";
import { getWriterModel } from "./client";
import {
  horoscopeSchema,
  storedPeriodContentSchema,
  type HoroscopeContent,
} from "./schemas";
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

export interface GenerateHoroscopesOptions {
  force?: boolean;
  locales?: readonly AppLocale[];
}

export interface GenerateHoroscopesResult {
  period: HoroscopePeriod;
  startDate: string;
  generated: number;
  skipped: number;
  failed: number;
}

interface ExistingContent {
  signId: string;
  content: HoroscopeContent;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unknown horoscope generation error";
}

function contentFromRecord(
  record: Pick<
    Horoscope,
    | "summary"
    | "love"
    | "career"
    | "money"
    | "health"
    | "family"
    | "luckyNumber"
    | "luckyColor"
    | "luckyColorHex"
    | "luckyDirection"
    | "advice"
    | "caution"
    | "ratings"
    | "content"
  >,
): HoroscopeContent | null {
  const periodContent = storedPeriodContentSchema.safeParse(record.content);
  if (!periodContent.success) return null;
  const { weekly, monthly, yearly } = periodContent.data;
  const parsed = horoscopeSchema.safeParse({
    summary: record.summary,
    love: record.love,
    career: record.career,
    money: record.money,
    health: record.health,
    family: record.family,
    luckyNumber: record.luckyNumber,
    luckyColor: record.luckyColor,
    luckyColorHex: record.luckyColorHex,
    luckyDirection: record.luckyDirection,
    advice: record.advice,
    caution: record.caution,
    ratings: record.ratings,
    ...(weekly ? { weekly } : {}),
    ...(monthly ? { monthly } : {}),
    ...(yearly ? { yearly } : {}),
  });
  return parsed.success ? parsed.data : null;
}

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
  options: GenerateHoroscopesOptions = {},
): Promise<GenerateHoroscopesResult> {
  if (!isDateString(startDate)) {
    throw new RangeError("startDate must be a valid YYYY-MM-DD date");
  }

  const signs = await db.sign.findMany({ orderBy: { slug: "asc" } });
  if (
    signs.length !== zodiacSigns.length ||
    signs.some((sign) => !zodiacNameBySlug[sign.slug])
  ) {
    throw new Error(
      "Database must be seeded with all twelve supported zodiac signs before generation",
    );
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const existingRows = await db.horoscope.findMany({
    where: { period, startDate: start },
    orderBy: { createdAt: "asc" },
  });
  const reusable = new Map<string, HoroscopeContent>();
  const heldKeys = new Set<string>();
  const priorByLocale: Record<AppLocale, ExistingContent[]> = {
    bn: [],
    en: [],
    hi: [],
  };

  for (const row of existingRows) {
    if (row.heldAt) {
      heldKeys.add(`${row.signId}:${row.locale}`);
      continue;
    }
    if (row.status !== HoroscopeStatus.published) continue;
    const content = contentFromRecord(row);
    if (!content) continue;
    const locale = row.locale as AppLocale;
    reusable.set(`${row.signId}:${locale}`, content);
    priorByLocale[locale].push({ signId: row.signId, content });
  }

  const requestedLocales = options.locales?.length
    ? [...new Set(options.locales)]
    : [...localeOrder];
  const requestedSet = new Set<AppLocale>(requestedLocales);
  const reusableCount = [...reusable.keys()].filter((key) =>
    requestedSet.has(key.split(":")[1] as AppLocale),
  ).length;
  const expected = signs.length * requestedLocales.length;
  if (!options.force && reusableCount === expected) {
    return { period, startDate, generated: 0, skipped: expected, failed: 0 };
  }

  const writerModel = getWriterModel();
  const signLogger =
    (signSlug: string): GenerationLogger =>
    async (entry) => {
      await db.generationLog.create({
        data: {
          ...entry,
          details: {
            ...(entry.details ?? {}),
            period,
            startDate,
            sign: signSlug,
          } as Prisma.InputJsonObject,
        },
      });
    };
  const astronomyDate = new Date(`${startDate}T06:00:00.000Z`);
  const factsBySign = calculateSkyFactsBySign(astronomyDate, DHAKA_OBSERVER);
  const generatedByLocale: Record<AppLocale, HoroscopeContent[]> = {
    bn: [],
    en: [],
    hi: [],
  };
  let generated = 0;
  let skipped = 0;
  const failures: string[] = [];

  const previousFor = (locale: AppLocale, signId: string) => [
    ...priorByLocale[locale]
      .filter((entry) => entry.signId !== signId)
      .map((entry) => entry.content),
    ...generatedByLocale[locale],
  ];

  for (let offset = 0; offset < signs.length; offset += 3) {
    const batch = signs.slice(offset, offset + 3);
    const results = await Promise.allSettled(
      batch.map(async (sign) => {
        try {
          const zodiacName = zodiacNameBySlug[sign.slug];
          const facts: SkyFacts = factsBySign[zodiacName];
          const missing: AppLocale[] = requestedLocales.filter(
            (locale) =>
              !heldKeys.has(`${sign.id}:${locale}`) &&
              (options.force || !reusable.has(`${sign.id}:${locale}`)),
          );

          if (missing.length === 0) {
            return { sign, facts, writes: [] as AppLocale[], contents: {} };
          }

          const storedBangla = reusable.get(`${sign.id}:bn`);
          const bangla =
            storedBangla && !missing.includes("bn")
              ? storedBangla
              : await generateHoroscope(
                  {
                    sign: zodiacName,
                    period,
                    date: startDate,
                    locale: "bn",
                    facts,
                  },
                  {
                    previousContent: previousFor("bn", sign.id),
                    logger: signLogger(sign.slug),
                  },
                );
          const contents: Partial<Record<AppLocale, HoroscopeContent>> = {};
          if (missing.includes("bn")) contents.bn = bangla;
          for (const locale of requestedLocales) {
            if (locale === "bn" || !missing.includes(locale)) continue;
            contents[locale] = await translateHoroscope(bangla, locale, {
              previousContent: previousFor(locale, sign.id),
              logger: signLogger(sign.slug),
            });
          }

          return { sign, facts, writes: missing, contents };
        } catch (error) {
          throw new Error(`${sign.slug}: ${errorMessage(error)}`);
        }
      }),
    );

    for (const settled of results) {
      if (settled.status === "rejected") {
        failures.push(errorMessage(settled.reason));
        continue;
      }

      const { sign, facts, writes, contents } = settled.value;
      if (writes.length === 0) {
        skipped += requestedLocales.length;
        continue;
      }

      const ratings = calculateHoroscopeRatings(facts, period);
      try {
        await db.$transaction(
          writes.map((locale) => {
            const content = contents[locale];
            if (!content) {
              throw new Error(`Missing ${locale} content for ${sign.slug}`);
            }
            return db.horoscope.upsert({
              where: {
                signId_period_startDate_locale: {
                  signId: sign.id,
                  period,
                  startDate: start,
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
                content: buildStoredContent(sign.gem, content, ratings),
                status: HoroscopeStatus.published,
                heldAt: null,
                model: writerModel,
              },
              create: {
                signId: sign.id,
                period,
                startDate: start,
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
                content: buildStoredContent(sign.gem, content, ratings),
                status: HoroscopeStatus.published,
                heldAt: null,
                model: writerModel,
              },
            });
          }),
        );
      } catch (error) {
        failures.push(`${sign.slug}: ${errorMessage(error)}`);
        continue;
      }

      for (const locale of writes) {
        const content = contents[locale];
        if (content) generatedByLocale[locale].push(content);
      }
      generated += writes.length;
      skipped += requestedLocales.length - writes.length;
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Horoscope generation incomplete: ${generated} localized records saved; ${failures.length} sign(s) failed: ${failures.join("; ")}`,
    );
  }

  return { period, startDate, generated, skipped, failed: 0 };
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
