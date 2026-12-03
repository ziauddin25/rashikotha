import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignCard } from "@/src/components/horoscope/sign-card";
import { zodiacSigns } from "@/src/constants/signs";
import type { AppLocale } from "@/src/lib/i18n-format";

export default async function ZodiacPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations("zodiac");
  const common = await getTranslations("common");

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <header className="max-w-3xl">
        <h1 className="text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {zodiacSigns.map((sign) => (
          <SignCard
            key={sign.slug}
            sign={sign}
            locale={appLocale}
            readMore={common("readMore")}
            href={`/zodiac/${sign.slug}`}
          />
        ))}
      </div>
    </article>
  );
}
