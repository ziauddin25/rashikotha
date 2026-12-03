import { notFound } from "next/navigation";
import { HoroscopePeriodDetail } from "@/src/components/horoscope/period-page";
import { zodiacSigns } from "@/src/constants/signs";
export function generateStaticParams() {
  return zodiacSigns.map(({ slug }) => ({ sign: slug }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign } = await params;
  if (!zodiacSigns.some((item) => item.slug === sign)) notFound();
  return <HoroscopePeriodDetail locale={locale} period="monthly" slug={sign} />;
}
