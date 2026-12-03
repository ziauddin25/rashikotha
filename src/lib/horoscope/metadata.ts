import type { Metadata } from "next";
import { connection } from "next/server";
import { zodiacSigns } from "@/src/constants/signs";
import type { AppLocale } from "@/src/lib/i18n-format";
import { getHoroscopeData } from "./service";
import {
  addDateDays,
  resolveHoroscopeDateRange,
  type HoroscopePeriod,
} from "./dates";

const locales: AppLocale[] = ["bn", "en", "hi"];
const localeNames: Record<AppLocale, "bn" | "en" | "hi"> = {
  bn: "bn",
  en: "en",
  hi: "hi",
};
const periodNames: Record<AppLocale, Record<HoroscopePeriod, string>> = {
  bn: {
    daily: "দৈনিক",
    weekly: "সাপ্তাহিক",
    monthly: "মাসিক",
    yearly: "বার্ষিক",
  },
  en: {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  },
  hi: { daily: "दैनिक", weekly: "साप्ताहिक", monthly: "मासिक", yearly: "वार्षिक" },
};
const metaCopy: Record<
  AppLocale,
  {
    title: (sign: string, period: string) => string;
    description: (sign: string, period: string) => string;
  }
> = {
  bn: {
    title: (sign, period) => `${sign} — ${period} রাশিফল`,
    description: (sign, period) =>
      `${sign} রাশির ${period} রাশিফল, ক্ষেত্রভিত্তিক রেটিং, শুভ তথ্য ও গ্রহ-অবস্থান দেখুন।`,
  },
  en: {
    title: (sign, period) => `${sign} ${period} Horoscope`,
    description: (sign, period) =>
      `Read the ${period.toLowerCase()} horoscope for ${sign}, including category ratings, lucky details and planetary positions.`,
  },
  hi: {
    title: (sign, period) => `${sign} — ${period} राशिफल`,
    description: (sign, period) =>
      `${sign} का ${period} राशिफल, क्षेत्रवार रेटिंग, शुभ जानकारी और ग्रहों की स्थिति पढ़ें।`,
  },
};

function urlPath(
  locale: AppLocale,
  period: HoroscopePeriod,
  slug: string,
  selector?: string,
) {
  const base = `${period}/${slug}`;
  const suffix = selector ? `/${selector}` : "";
  return (
    `${locale === "bn" ? "" : `/${locale}`}/${base}${suffix}` ||
    `/${base}${suffix}`
  );
}

export async function makeHoroscopeMetadata(input: {
  locale: AppLocale;
  period: HoroscopePeriod;
  slug: string;
  selector?: string;
}): Promise<Metadata> {
  await connection();
  const sign = zodiacSigns.find((item) => item.slug === input.slug);
  if (!sign) return {};
  let range;
  try {
    range = resolveHoroscopeDateRange(input.period, input.selector);
  } catch {
    return {};
  }
  const localeSign =
    input.locale === "bn" ? sign.bn : input.locale === "hi" ? sign.hi : sign.en;
  const periodTitle = periodNames[input.locale][input.period];
  const title = metaCopy[input.locale].title(localeSign, periodTitle);
  let description = metaCopy[input.locale].description(localeSign, periodTitle);
  try {
    const data = await getHoroscopeData(input);
    if (data?.reading) {
      description = data.reading
        .split(/(?<=[.!?।])\s+/u)
        .slice(0, 2)
        .join(" ")
        .slice(0, 300);
    }
  } catch {
    // Metadata remains useful while the content store is unavailable.
  }
  let canonicalSelector = input.selector;
  if (input.period === "daily") {
    if (range.start === range.currentStart) canonicalSelector = undefined;
    else if (input.selector === "yesterday" || input.selector === "tomorrow")
      canonicalSelector = range.start;
  } else if (range.start === range.currentStart) canonicalSelector = undefined;
  const canonicalPath = urlPath(
    input.locale,
    input.period,
    input.slug,
    canonicalSelector,
  );
  const languages = Object.fromEntries(
    locales.map((locale) => [
      localeNames[locale],
      `${locale === "bn" ? "" : `/${locale}`}/${input.period}/${input.slug}${canonicalSelector ? `/${canonicalSelector}` : ""}` ||
        `/${input.period}/${input.slug}${canonicalSelector ? `/${canonicalSelector}` : ""}`,
    ]),
  );
  const yesterdayBoundary = addDateDays(range.currentStart, -30);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com";
  const imageUrl = `${baseUrl}/api/v1/card/${input.period}/${input.locale}/${range.start}/${input.slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: { ...languages, "x-default": languages.bn },
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: canonicalPath,
      images: [{ url: imageUrl, width: 1080, height: 1350, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
    robots:
      input.period === "daily" && range.start < yesterdayBoundary
        ? { index: false, follow: true }
        : undefined,
  };
}

export async function routeHoroscopeMetadata(input: {
  params: Promise<Record<string, string>>;
  period: HoroscopePeriod;
  selectorKey?: string;
}): Promise<Metadata> {
  const params = await input.params;
  if (!locales.includes(params.locale as AppLocale) || !params.sign) return {};
  return makeHoroscopeMetadata({
    locale: params.locale as AppLocale,
    period: input.period,
    slug: params.sign,
    selector: input.selectorKey ? params[input.selectorKey] : undefined,
  });
}
