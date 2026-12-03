import { notFound } from "next/navigation";
import { SignHoroscopeBoundary } from "@/src/components/horoscope/sign-horoscope-page";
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
    period: "daily",
    selectorKey: "date",
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; sign: string; date: string }>;
}) {
  const { locale, sign, date } = await params;
  if (!zodiacSigns.some((item) => item.slug === sign)) notFound();
  return (
    <SignHoroscopeBoundary
      locale={locale}
      slug={sign}
      period="daily"
      selector={date}
    />
  );
}
