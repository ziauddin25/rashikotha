import { zodiacSigns } from "@/src/constants/signs";
import { renderSignCardImage } from "@/src/lib/daily-cards/sign-card";
import { ApiError } from "@/src/lib/api/http";
import type { AppLocale } from "@/src/lib/i18n-format";
import type { HoroscopePeriod } from "@/src/lib/horoscope/dates";

const periods = ["daily", "weekly", "monthly", "yearly"] as const;
const locales = ["bn", "en", "hi"] as const;

const CARD_HEADERS = {
  "Content-Type": "image/png",
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
} as const;

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      period: string;
      locale: string;
      date: string;
      sign: string;
    }>;
  },
) {
  const { period, locale, date, sign: slug } = await params;
  if (
    !zodiacSigns.some((item) => item.slug === slug) ||
    !periods.includes(period as (typeof periods)[number]) ||
    !locales.includes(locale as (typeof locales)[number])
  ) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const image = await renderSignCardImage({
      period: period as HoroscopePeriod,
      locale: locale as AppLocale,
      date,
      slug,
    });
    if (!image) {
      return new Response("Horoscope card data is not available.", {
        status: 503,
      });
    }
    return new Response(image, { headers: CARD_HEADERS });
  } catch (error) {
    if (error instanceof ApiError) {
      return new Response(error.message, { status: error.status });
    }
    console.error("Could not render horoscope share card.", error);
    return new Response("Could not render horoscope share card.", {
      status: 503,
    });
  }
}
