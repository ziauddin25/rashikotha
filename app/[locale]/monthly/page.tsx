import { HoroscopePeriodIndex } from "@/src/components/horoscope/period-page";
import { translatedPageMetadata } from "@/src/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/monthly",
    namespace: "common",
    titleKey: "monthlyIndex",
    descriptionKey: "monthlyIndexDescription",
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <HoroscopePeriodIndex locale={locale} period="monthly" />;
}
