import {
  HoroscopePeriod,
  HoroscopeStatus,
  Locale,
  Prisma,
} from "@prisma/client";
import { zodiacSigns } from "@/src/constants/signs";
import { compatibleSigns } from "@/src/constants/compatible-signs";
import {
  calculateSkyFactsBySign,
  DHAKA_OBSERVER,
  type ZodiacSignName,
} from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import { getCached, getRedis } from "@/src/lib/api/redis";
import { ApiError, parseDateAtDhakaNoon } from "@/src/lib/api/http";
import {
  storedPeriodContentSchema,
  type HoroscopeContent,
} from "@/src/lib/ai/schemas";
import {
  resolveHoroscopeDateRange,
  buildHoroscopeNavigation,
  type HoroscopePeriod as PagePeriod,
} from "./dates";

const databasePeriod: Record<PagePeriod, HoroscopePeriod> = {
  daily: HoroscopePeriod.daily,
  weekly: HoroscopePeriod.weekly,
  monthly: HoroscopePeriod.monthly,
  yearly: HoroscopePeriod.yearly,
};

const zodiacNameBySlug = Object.fromEntries(
  zodiacSigns.map((sign) => [sign.slug, sign.en]),
) as Record<string, ZodiacSignName>;
const generationLocks = new Map<string, Promise<void>>();

async function generateOnDemand(
  period: PagePeriod,
  startDate: string,
  signId: string,
  locale: Locale,
  locales?: readonly AppLocale[],
) {
  const key = `hgen:${period}:${startDate}`;
  const active = generationLocks.get(key);
  if (active) return active;
  const redis = getRedis();
  const redisLock = redis
    ? await redis.set(key, "1", { nx: true, ex: 300 })
    : "OK";
  if (redisLock !== "OK") {
    for (let attempt = 0; attempt < 10; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const existing = await db.horoscope.findUnique({
        where: {
          signId_period_startDate_locale: {
            signId,
            period: databasePeriod[period],
            startDate: new Date(`${startDate}T00:00:00.000Z`),
            locale,
          },
        },
      });
      if (existing?.status === HoroscopeStatus.published) return;
    }
    throw new ApiError(
      "Horoscope generation is still in progress.",
      "DATA_NOT_READY",
      503,
    );
  }
  const task = import("@/src/lib/ai/generate").then(
    ({ generateHoroscopesForDate }) =>
      generateHoroscopesForDate(databasePeriod[period], startDate, {
        locales,
      }).then(() => undefined),
  );
  generationLocks.set(key, task);
  try {
    await task;
  } finally {
    generationLocks.delete(key);
    if (redis) await redis.del(key);
  }
}

export interface HoroscopePageData {
  sign: {
    slug: string;
    symbol: string;
    name: string;
    dates: string;
    dateRange: string;
    nameEn: string;
    element: string;
    ruler: string;
    gem: string;
  };
  period: PagePeriod;
  startDate: string;
  range: { start: string; end: string; label: string };
  locale: AppLocale;
  summary: string;
  reading: string;
  love: string;
  career: string;
  money: string;
  health: string;
  family: string;
  luckyNumber: number;
  luckyColor: string;
  luckyColorHex: string;
  luckyDirection: string;
  advice: string[];
  caution: string;
  ratings: HoroscopeRatings;
  generatedAt: string;
  sky: ReturnType<typeof calculateSkyFactsBySign>[ZodiacSignName];
  content: {
    reading: string;
    ratings: {
      money: number;
      family: number;
      relationship: number;
      career: number;
      health?: number;
    };
    lucky: {
      number: number;
      color: { name: string; hex: string };
      direction: string;
      gem: string;
      days: string[];
    };
    remedies: string[];
    caution: string;
    weekly?: HoroscopeContent["weekly"];
    monthly?: HoroscopeContent["monthly"];
    yearly?: HoroscopeContent["yearly"];
  };
  nav: ReturnType<typeof buildHoroscopeNavigation> & {
    compatibleSigns: string[];
  };
  seo: { title: string; description: string };
}

export interface HoroscopeRatings {
  love: number;
  career: number;
  money: number;
  health: number;
  family: number;
}

function readRatings(value: Prisma.JsonValue): HoroscopeRatings {
  const source =
    value && !Array.isArray(value) && typeof value === "object" ? value : {};
  const rating = (key: keyof HoroscopeRatings) => {
    const candidate = source[key];
    return typeof candidate === "number" && candidate >= 1 && candidate <= 5
      ? Math.round(candidate)
      : 3;
  };
  return {
    love: rating("love"),
    career: rating("career"),
    money: rating("money"),
    health: rating("health"),
    family: rating("family"),
  };
}

function cacheSeconds(period: PagePeriod, start: string, end: string): number {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (start <= today && today <= end) {
    const expiresAtDhakaMidnight = new Date(`${end}T18:00:00.000Z`).getTime();
    return Math.max(
      60,
      Math.ceil((expiresAtDhakaMidnight - Date.now()) / 1000),
    );
  }
  return period === "daily" ? 3600 : 21_600;
}

function formatRangeLabel(
  period: PagePeriod,
  start: string,
  end: string,
  locale: AppLocale,
) {
  const localeTag =
    locale === "bn" ? "bn-BD" : locale === "hi" ? "hi-IN" : "en-US";
  const startDate = new Date(`${start}T06:00:00.000Z`);
  if (period === "yearly")
    return new Intl.NumberFormat(localeTag, { useGrouping: false }).format(
      Number(start.slice(0, 4)),
    );
  if (period === "monthly")
    return new Intl.DateTimeFormat(localeTag, {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(startDate);
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  };
  const formatter = new Intl.DateTimeFormat(
    localeTag,
    period === "daily" ? { ...options, weekday: "long" } : options,
  );
  const first = formatter.format(startDate);
  return period === "daily"
    ? first
    : `${first} – ${formatter.format(new Date(`${end}T06:00:00.000Z`))}`;
}

export function resolveHoroscopeRange(period: PagePeriod, selector?: string) {
  return resolveHoroscopeDateRange(period, selector);
}

export async function getHoroscopeData(input: {
  locale: AppLocale;
  period: PagePeriod;
  slug: string;
  selector?: string;
  locales?: readonly AppLocale[];
}): Promise<HoroscopePageData | null> {
  const reference = zodiacSigns.find((item) => item.slug === input.slug);
  if (!reference) throw new ApiError("Sign not found.", "NOT_FOUND", 404);
  const range = resolveHoroscopeDateRange(input.period, input.selector);
  const startDate = range.start;
  const period = databasePeriod[input.period];
  const key = `hs:${input.period}:${input.slug}:${startDate}:${input.locale}`;
  return getCached(
    key,
    cacheSeconds(input.period, range.start, range.end),
    async () => {
      const sign = await db.sign.findUnique({
        where: { slug: input.slug },
        include: {
          translations: { where: { locale: input.locale as Locale } },
        },
      });
      const translation = sign?.translations[0];
      if (!sign || !translation) {
        throw new ApiError(
          "Sign translations are not available yet.",
          "DATA_NOT_READY",
          503,
        );
      }
      let horoscope = await db.horoscope.findUnique({
        where: {
          signId_period_startDate_locale: {
            signId: sign.id,
            period,
            startDate: new Date(`${startDate}T00:00:00.000Z`),
            locale: input.locale as Locale,
          },
        },
      });
      if (!horoscope) {
        await generateOnDemand(
          input.period,
          startDate,
          sign.id,
          input.locale as Locale,
          input.locales,
        );
        horoscope = await db.horoscope.findUnique({
          where: {
            signId_period_startDate_locale: {
              signId: sign.id,
              period,
              startDate: new Date(`${startDate}T00:00:00.000Z`),
              locale: input.locale as Locale,
            },
          },
        });
      }
      if (!horoscope || horoscope.status !== HoroscopeStatus.published)
        return null;
      const parsedPeriodContent = storedPeriodContentSchema.safeParse(
        horoscope.content,
      );
      const periodContent = parsedPeriodContent.success
        ? parsedPeriodContent.data
        : {};
      const ratings = readRatings(horoscope.ratings);
      const nav = buildHoroscopeNavigation(input.period, input.slug, range);

      const zodiacName = zodiacNameBySlug[input.slug];
      const sky = calculateSkyFactsBySign(
        parseDateAtDhakaNoon(startDate),
        DHAKA_OBSERVER,
      )[zodiacName];
      return {
        sign: {
          slug: sign.slug,
          symbol: sign.symbol,
          name: translation.name,
          dates: translation.dates,
          dateRange: translation.dates,
          nameEn: reference.en,
          element: sign.element,
          ruler: sign.ruler,
          gem: sign.gem,
        },
        period: input.period,
        startDate,
        range: {
          start: range.start,
          end: range.end,
          label: formatRangeLabel(
            input.period,
            range.start,
            range.end,
            input.locale,
          ),
        },
        locale: input.locale,
        summary: horoscope.summary,
        reading: [
          horoscope.summary,
          horoscope.love,
          horoscope.career,
          horoscope.money,
          horoscope.health,
          horoscope.family,
        ].join(" "),
        love: horoscope.love,
        career: horoscope.career,
        money: horoscope.money,
        health: horoscope.health,
        family: horoscope.family,
        luckyNumber: horoscope.luckyNumber,
        luckyColor: horoscope.luckyColor,
        luckyColorHex: /^#[0-9a-fA-F]{6}$/.test(horoscope.luckyColorHex)
          ? horoscope.luckyColorHex
          : "#b08d57",
        luckyDirection: horoscope.luckyDirection,
        advice: horoscope.advice,
        caution: horoscope.caution,
        ratings: readRatings(horoscope.ratings),
        generatedAt: horoscope.createdAt.toISOString(),
        sky,
        content: {
          reading: [
            horoscope.summary,
            horoscope.love,
            horoscope.career,
            horoscope.money,
            horoscope.health,
            horoscope.family,
          ].join(" "),
          ratings: {
            money: ratings.money,
            family: ratings.family,
            relationship: ratings.love,
            career: ratings.career,
            ...(input.period === "daily" ? {} : { health: ratings.health }),
          },
          lucky: {
            number: horoscope.luckyNumber,
            color: {
              name: horoscope.luckyColor,
              hex: /^#[0-9a-fA-F]{6}$/.test(horoscope.luckyColorHex)
                ? horoscope.luckyColorHex
                : "#b08d57",
            },
            direction: horoscope.luckyDirection,
            gem: sign.gem,
            days: periodContent.weekly
              ? periodContent.weekly.days
                  .filter((day) => day.mood >= 4)
                  .map((day) => day.date)
              : periodContent.monthly
                ? periodContent.monthly.bestDates
                : periodContent.yearly
                  ? periodContent.yearly.keyMonths.map((item) =>
                      String(item.month),
                    )
                  : [],
          },
          remedies: horoscope.advice,
          caution: horoscope.caution,
          ...periodContent,
        },
        nav: { ...nav, compatibleSigns: compatibleSigns[input.slug] ?? [] },
        seo: {
          title: `${translation.name} ${input.period} horoscope`,
          description: [horoscope.summary, horoscope.love, horoscope.career]
            .join(" ")
            .split(/(?<=[.!?।])\s+/u)
            .slice(0, 2)
            .join(" ")
            .slice(0, 300),
        },
      } satisfies HoroscopePageData;
    },
  );
}
