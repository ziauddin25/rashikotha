import { notFound } from "next/navigation";
import { SignHoroscopeBoundary } from "@/src/components/horoscope/sign-horoscope-page";
import { zodiacSigns } from "@/src/constants/signs";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign } = await params;
  if (!zodiacSigns.some((item) => item.slug === sign)) notFound();
  return (
    <SignHoroscopeBoundary
      locale={locale}
      slug={sign}
      period="daily"
      selector="yesterday"
    />
  );
}
import { makeHoroscopeMetadata } from "@/src/lib/horoscope/metadata";
import type { AppLocale } from "@/src/lib/i18n-format";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign } = await params;
  if (!["bn", "en", "hi"].includes(locale)) return {};
  return makeHoroscopeMetadata({
    locale: locale as AppLocale,
    period: "daily",
    slug: sign,
    selector: "yesterday",
  });
}
