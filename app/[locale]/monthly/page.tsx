import { HoroscopePeriodIndex } from "@/src/components/horoscope/period-page";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <HoroscopePeriodIndex locale={locale} period="monthly" />;
}
