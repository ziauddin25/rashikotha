import { notFound } from "next/navigation";
import { HoroscopePeriodDetail } from "@/src/components/horoscope/period-page";
import { zodiacSigns } from "@/src/constants/signs";
import { routeHoroscopeMetadata } from "@/src/lib/horoscope/metadata";

export const instant = false;
export function generateMetadata({
  params,
}: {
  params: Promise<Record<string, string>>;
}) {
  return routeHoroscopeMetadata({
    params,
    period: "yearly",
    selectorKey: "year",
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; sign: string; year: string }>;
}) {
  const { locale, sign, year } = await params;
  if (!zodiacSigns.some((item) => item.slug === sign)) notFound();
  return (
    <HoroscopePeriodDetail
      locale={locale}
      period="yearly"
      slug={sign}
      selector={year}
    />
  );
}
