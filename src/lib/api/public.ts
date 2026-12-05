import { HoroscopePeriod, HoroscopeStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { zodiacSigns } from "@/src/constants/signs";
import { calculateSkyFacts } from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import { getPeriodStartDate } from "@/src/lib/ai/generate";
import {
  resolveHoroscopeDateRange,
  type HoroscopePeriod as PageHoroscopePeriod,
} from "@/src/lib/horoscope/dates";
import { getHoroscopeData } from "@/src/lib/horoscope/service";
import {
  ApiError,
  parseDateAtDhakaNoon,
  parseDateQuery,
  readJsonBody,
  successResponse,
} from "./http";
import { getCached } from "./redis";
import type { NextRequest } from "next/server";

const signSlugSchema = z.string().regex(/^[a-z]+$/);
const compatibilitySchema = z
  .object({
    signA: signSlugSchema,
    signB: signSlugSchema,
  })
  .strict();

function horoscopeSignMeta(
  sign: (typeof zodiacSigns)[number],
  locale: AppLocale,
) {
  return {
    slug: sign.slug,
    name: locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en,
    nameEn: sign.en,
    symbol: sign.symbol,
    dateRange:
      locale === "bn"
        ? sign.dates
        : locale === "hi"
          ? sign.datesHi
          : sign.datesEn,
    element: sign.element,
  };
}

function cachedSuccess<T>(
  key: string,
  ttl: number,
  locale: AppLocale,
  load: () => Promise<T>,
) {
  return getCached(key, ttl, load).then((value) =>
    successResponse(value, locale, {
      headers: {
        "Cache-Control": `public, s-maxage=${ttl}, stale-while-revalidate=${ttl}`,
      },
    }),
  );
}

function localeValue(locale: AppLocale) {
  return locale as Prisma.EnumLocaleFilter["equals"];
}

async function findSigns(locale: AppLocale) {
  const signs = await db.sign.findMany({
    include: { translations: { where: { locale: localeValue(locale) } } },
  });
  if (signs.length !== zodiacSigns.length) {
    throw new ApiError(
      "Sign catalog is not available yet.",
      "DATA_NOT_READY",
      503,
    );
  }
  return zodiacSigns.map((reference) => {
    const sign = signs.find((item) => item.slug === reference.slug);
    const translation = sign?.translations[0];
    if (!sign || !translation) {
      throw new ApiError(
        "Sign translations are not available yet.",
        "DATA_NOT_READY",
        503,
      );
    }
    return {
      slug: sign.slug,
      symbol: sign.symbol,
      element: sign.element,
      ruler: sign.ruler,
      gem: sign.gem,
      dates: translation.dates,
      name: translation.name,
      traits: translation.traits,
    };
  });
}

export async function getSign(locale: AppLocale, slug: string) {
  const parsedSlug = signSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    throw new ApiError("Invalid sign slug.", "VALIDATION_ERROR", 400);
  }
  const reference = zodiacSigns.find((sign) => sign.slug === parsedSlug.data);
  if (!reference) throw new ApiError("Sign not found.", "NOT_FOUND", 404);
  const sign = await db.sign.findUnique({
    where: { slug: parsedSlug.data },
    include: { translations: { where: { locale: localeValue(locale) } } },
  });
  const translation = sign?.translations[0];
  if (!sign || !translation) {
    throw new ApiError("Sign not found.", "NOT_FOUND", 404);
  }
  return {
    slug: sign.slug,
    symbol: sign.symbol,
    element: sign.element,
    ruler: sign.ruler,
    gem: sign.gem,
    dates: translation.dates,
    name: translation.name,
    traits: translation.traits,
  };
}

async function getHoroscope(
  locale: AppLocale,
  periodName: PageHoroscopePeriod,
  slug: string,
  range: ReturnType<typeof resolveHoroscopeDateRange>,
) {
  const selector =
    periodName === "monthly"
      ? range.start.slice(0, 7)
      : periodName === "yearly"
        ? range.start.slice(0, 4)
        : range.start;
  const result = await getHoroscopeData({
    locale,
    period: periodName,
    slug,
    selector,
  });
  if (!result) {
    throw new ApiError(
      "Horoscope is not available for this date.",
      "NOT_FOUND",
      404,
    );
  }
  return result;
}

export async function getTodayHoroscopes(locale: AppLocale, date: string) {
  const startDate = getPeriodStartDate(
    HoroscopePeriod.daily,
    parseDateAtDhakaNoon(date),
  );
  const entries = await db.horoscope.findMany({
    where: {
      period: HoroscopePeriod.daily,
      startDate: new Date(`${startDate}T00:00:00.000Z`),
      locale,
      status: HoroscopeStatus.published,
    },
    include: {
      sign: { include: { translations: { where: { locale } } } },
    },
  });
  if (!entries.length) {
    throw new ApiError(
      "Today's horoscopes are not available yet.",
      "NOT_FOUND",
      404,
    );
  }
  return zodiacSigns.flatMap((reference) => {
    const entry = entries.find((item) => item.sign.slug === reference.slug);
    if (!entry || !entry.sign.translations[0]) return [];
    return [
      {
        sign: {
          slug: entry.sign.slug,
          name: entry.sign.translations[0].name,
          symbol: entry.sign.symbol,
        },
        summary: entry.summary,
        luckyNumber: entry.luckyNumber,
        luckyColor: entry.luckyColor,
        luckyDirection: entry.luckyDirection,
      },
    ];
  });
}

async function getCompatibility(request: NextRequest, locale: AppLocale) {
  const input = await readJsonBody(request, compatibilitySchema);
  const signA = await db.sign.findUnique({ where: { slug: input.signA } });
  const signB = await db.sign.findUnique({ where: { slug: input.signB } });
  if (!signA || !signB) {
    throw new ApiError(
      "One or both zodiac signs were not found.",
      "NOT_FOUND",
      404,
    );
  }
  const pair =
    (await db.compatibilityPair.findUnique({
      where: { signAId_signBId: { signAId: signA.id, signBId: signB.id } },
    })) ??
    (await db.compatibilityPair.findUnique({
      where: { signAId_signBId: { signAId: signB.id, signBId: signA.id } },
    }));
  if (!pair) {
    throw new ApiError(
      "Compatibility data is not available.",
      "NOT_FOUND",
      404,
    );
  }
  const localized = (value: Prisma.JsonValue) => {
    if (!value || Array.isArray(value) || typeof value !== "object")
      return null;
    return value[locale] ?? null;
  };
  return {
    signA: input.signA,
    signB: input.signB,
    score: pair.score,
    love: localized(pair.love),
    friendship: localized(pair.friendship),
    work: localized(pair.work),
  };
}

function normalizeDreamQuery(query: string): string {
  return query.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export async function handlePublicApi(
  request: NextRequest,
  path: string[],
  locale: AppLocale,
) {
  const method = request.method;

  if (method === "GET" && path.length === 1 && path[0] === "signs") {
    return cachedSuccess(`v1:${locale}:signs`, 86_400, locale, () =>
      findSigns(locale),
    );
  }
  if (method === "GET" && path.length === 2 && path[0] === "signs") {
    return cachedSuccess(`v1:${locale}:sign:${path[1]}`, 86_400, locale, () =>
      getSign(locale, path[1]),
    );
  }

  if (
    method === "GET" &&
    path.length === 2 &&
    path[0] === "horoscope" &&
    ["daily", "weekly", "monthly", "yearly"].includes(path[1])
  ) {
    const periodName = path[1] as PageHoroscopePeriod;
    const selector =
      request.nextUrl.searchParams.get(
        periodName === "daily"
          ? "date"
          : periodName === "weekly"
            ? "start"
            : periodName === "monthly"
              ? "month"
              : "year",
      ) ?? undefined;
    let range: ReturnType<typeof resolveHoroscopeDateRange>;
    try {
      range = resolveHoroscopeDateRange(periodName, selector);
    } catch (error) {
      if (error instanceof RangeError)
        throw new ApiError(error.message, "VALIDATION_ERROR", 422);
      throw error;
    }
    const selectorForService =
      periodName === "monthly"
        ? range.start.slice(0, 7)
        : periodName === "yearly"
          ? range.start.slice(0, 4)
          : range.start;
    const ttl = periodName === "daily" ? 3600 : 21_600;
    return cachedSuccess(
      `hs:list:${periodName}:${range.start}:${locale}`,
      ttl,
      locale,
      async () => {
        const rows = await Promise.all(
          zodiacSigns.map(async (sign) => {
            const horoscope = await getHoroscopeData({
              locale,
              period: periodName,
              slug: sign.slug,
              selector: selectorForService,
            });
            if (!horoscope)
              return {
                sign: horoscopeSignMeta(sign, locale),
                summary: null,
                ratings: null,
              };
            const ratings = horoscope.content.ratings;
            const values = [
              ratings.money,
              ratings.family,
              ratings.relationship,
              ratings.career,
              ...(ratings.health === undefined ? [] : [ratings.health]),
            ];
            return {
              sign: horoscopeSignMeta(sign, locale),
              summary: horoscope.summary,
              ratings,
              ratingsAverage:
                Math.round(
                  (values.reduce((sum, value) => sum + value, 0) /
                    values.length) *
                    10,
                ) / 10,
            };
          }),
        );
        return {
          period: periodName,
          range: { start: range.start, end: range.end },
          signs: rows,
        };
      },
    );
  }

  if (method === "GET" && path.length === 3 && path[0] === "horoscope") {
    const periodNames = ["daily", "weekly", "monthly", "yearly"] as const;
    if (!periodNames.includes(path[1] as (typeof periodNames)[number])) {
      throw new ApiError("Unknown horoscope period.", "NOT_FOUND", 404);
    }
    const periodName = path[1] as PageHoroscopePeriod;
    const selector =
      request.nextUrl.searchParams.get(
        periodName === "daily"
          ? "date"
          : periodName === "weekly"
            ? "start"
            : periodName === "monthly"
              ? "month"
              : "year",
      ) ?? undefined;
    let range: ReturnType<typeof resolveHoroscopeDateRange>;
    try {
      range = resolveHoroscopeDateRange(periodName, selector);
    } catch (error) {
      if (error instanceof RangeError) {
        throw new ApiError(error.message, "VALIDATION_ERROR", 422);
      }
      throw error;
    }
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const ttl =
      range.start <= today && today <= range.end
        ? Math.max(
            60,
            Math.ceil(
              (new Date(`${range.end}T18:00:00.000Z`).getTime() - Date.now()) /
                1000,
            ),
          )
        : periodName === "daily"
          ? 3600
          : 21_600;
    return cachedSuccess(
      `hs:${periodName}:${path[2]}:${range.start}:${locale}`,
      ttl,
      locale,
      () => getHoroscope(locale, periodName, path[2], range),
    );
  }
  if (
    method === "GET" &&
    path.length === 2 &&
    path[0] === "horoscope" &&
    path[1] === "today"
  ) {
    const date = parseDateQuery(request);
    return cachedSuccess(
      `v1:${locale}:horoscope:today:${date}`,
      3600,
      locale,
      () => getTodayHoroscopes(locale, date),
    );
  }

  if (method === "GET" && path.length === 1 && path[0] === "panjika") {
    const date = parseDateQuery(request);
    return cachedSuccess(
      `v1:${locale}:panjika:${date}`,
      3600,
      locale,
      async () => {
        const facts = calculateSkyFacts(parseDateAtDhakaNoon(date));
        return {
          date,
          bengaliDate: facts.panjika.bengaliDate,
          weekday: facts.panjika.weekday,
          tithi: facts.tithi,
          nakshatra: facts.nakshatra,
          sunrise: facts.panjika.sunrise,
          sunset: facts.panjika.sunset,
          rahuKal: facts.panjika.rahuKal,
          auspiciousTimes: [],
        };
      },
    );
  }
  if (
    method === "GET" &&
    path.length === 2 &&
    path[0] === "sky" &&
    path[1] === "moon"
  ) {
    const date = parseDateQuery(request);
    return cachedSuccess(
      `v1:${locale}:moon:${date}`,
      3600,
      locale,
      async () => {
        const facts = calculateSkyFacts(parseDateAtDhakaNoon(date));
        return {
          date,
          sign: facts.moonSign,
          phase: facts.moonPhase.name,
          illumination: facts.moonPhase.illumination,
        };
      },
    );
  }
  if (
    method === "GET" &&
    path.length === 2 &&
    path[0] === "sky" &&
    path[1] === "planets"
  ) {
    const date = parseDateQuery(request);
    return cachedSuccess(
      `v1:${locale}:planets:${date}`,
      3600,
      locale,
      async () => {
        const facts = calculateSkyFacts(parseDateAtDhakaNoon(date));
        return { date, ayanamsa: facts.ayanamsa, planets: facts.planets };
      },
    );
  }
  if (method === "GET" && path.length === 1 && path[0] === "lucky") {
    const date = parseDateQuery(request);
    return cachedSuccess(
      `v1:${locale}:lucky:${date}`,
      3600,
      locale,
      async () => {
        const startDate = getPeriodStartDate(
          HoroscopePeriod.daily,
          parseDateAtDhakaNoon(date),
        );
        const entries = await db.horoscope.findMany({
          where: {
            period: HoroscopePeriod.daily,
            startDate: new Date(`${startDate}T00:00:00.000Z`),
            locale,
            status: HoroscopeStatus.published,
          },
          include: {
            sign: { include: { translations: { where: { locale } } } },
          },
        });
        if (!entries.length) {
          throw new ApiError(
            "Lucky details are not available yet.",
            "NOT_FOUND",
            404,
          );
        }
        const bySlug = new Map(entries.map((entry) => [entry.sign.slug, entry]));
        const weekday = factsWeekday(date);
        return zodiacSigns.flatMap((reference) => {
          const entry = bySlug.get(reference.slug);
          if (!entry) return [];
          const meta = horoscopeSignMeta(reference, locale);
          return [
            {
              slug: meta.slug,
              sign: meta.name,
              name: meta.name,
              symbol: meta.symbol,
              dateRange: meta.dateRange,
              number: entry.luckyNumber,
              color: entry.luckyColor,
              colorHex: /^#[0-9a-fA-F]{6}$/.test(entry.luckyColorHex)
                ? entry.luckyColorHex
                : "#b08d57",
              direction: entry.luckyDirection,
              gem: entry.sign.gem,
              timeSlot: luckyTimeSlot(date, reference.slug),
              day: weekday,
            },
          ];
        });
      },
    );
  }
  if (method === "POST" && path.length === 1 && path[0] === "compatibility") {
    const result = await getCompatibility(request, locale);
    return successResponse(result, locale);
  }
  if (method === "GET" && path.length === 1 && path[0] === "dreams") {
    const query = normalizeDreamQuery(
      request.nextUrl.searchParams.get("q") ?? "",
    );
    if (query.length > 100) {
      throw new ApiError(
        "q must be 100 characters or fewer.",
        "VALIDATION_ERROR",
        400,
      );
    }
    return cachedSuccess(
      `v1:${locale}:dreams:${query.toLocaleLowerCase()}`,
      3600,
      locale,
      async () => {
        const where: Prisma.DreamWhereInput = query
          ? {
              OR: [
                { keywords: { has: query } },
                {
                  translations: {
                    some: {
                      locale,
                      OR: [
                        { title: { contains: query, mode: "insensitive" } },
                        { meaning: { contains: query, mode: "insensitive" } },
                      ],
                    },
                  },
                },
              ],
            }
          : {};
        const dreams = await db.dream.findMany({
          where,
          take: query ? 30 : 100,
          include: { translations: { where: { locale } } },
          orderBy: { slug: "asc" },
        });
        return dreams.flatMap((dream) => {
          const translation = dream.translations[0];
          return translation
            ? [
                {
                  slug: dream.slug,
                  category: dream.category,
                  title: translation.title,
                  meaning: translation.meaning,
                },
              ]
            : [];
        });
      },
    );
  }
  if (method === "GET" && path.length === 2 && path[0] === "dreams") {
    const slug = z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .safeParse(path[1]);
    if (!slug.success)
      throw new ApiError("Invalid dream slug.", "VALIDATION_ERROR", 400);
    return cachedSuccess(
      `v1:${locale}:dream:${slug.data}`,
      86_400,
      locale,
      async () => {
        const dream = await db.dream.findUnique({
          where: { slug: slug.data },
          include: { translations: { where: { locale } } },
        });
        const translation = dream?.translations[0];
        if (!dream || !translation) {
          throw new ApiError("Dream not found.", "NOT_FOUND", 404);
        }
        return {
          slug: dream.slug,
          category: dream.category,
          title: translation.title,
          meaning: translation.meaning,
        };
      },
    );
  }
  if (method === "GET" && path.length === 1 && path[0] === "glossary") {
    return cachedSuccess(`v1:${locale}:glossary`, 86_400, locale, async () => {
      const terms = await db.term.findMany({
        include: { translations: { where: { locale } } },
        orderBy: { slug: "asc" },
      });
      return terms.flatMap((term) => {
        const translation = term.translations[0];
        return translation
          ? [
              {
                slug: term.slug,
                category: term.category,
                name: translation.name,
                definition: translation.definition,
              },
            ]
          : [];
      });
    });
  }
  if (method === "GET" && path.length === 1 && path[0] === "faq") {
    return cachedSuccess(`v1:${locale}:faq`, 86_400, locale, async () => {
      const faqs = await db.faq.findMany({
        include: { translations: { where: { locale } } },
        orderBy: { sortOrder: "asc" },
      });
      return faqs.flatMap((faq) => {
        const translation = faq.translations[0];
        return translation
          ? [
              {
                slug: faq.slug,
                question: translation.question,
                answer: translation.answer,
              },
            ]
          : [];
      });
    });
  }

  throw new ApiError("API endpoint not found.", "NOT_FOUND", 404);
}

function factsWeekday(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "long",
  }).format(parseDateAtDhakaNoon(date));
}

export const LUCKY_TIME_SLOT_COUNT = 8;

export function luckyTimeSlot(date: string, slug: string): number {
  const key = `${date}:${slug}`;
  let hash = 0;
  for (let index = 0; index < key.length; index++) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return hash % LUCKY_TIME_SLOT_COUNT;
}
