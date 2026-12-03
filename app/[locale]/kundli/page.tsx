import { getTranslations, setRequestLocale } from "next-intl/server";
import { KundliForm } from "@/src/components/astrology/kundli-form";
import type { AppLocale } from "@/src/lib/i18n-format";

export default async function KundliPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("kundli");

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <KundliForm
        locale={locale as AppLocale}
        labels={{
          dob: t("dob"),
          tob: t("tob"),
          latitude: t("latitude"),
          longitude: t("longitude"),
          timezone: t("timezone"),
          location: t("location"),
          searching: t("searching"),
          placeUnavailable: t("placeUnavailable"),
          coordinatesHint: t("coordinatesHint"),
          placeAttribution: t("placeAttribution"),
          calculate: t("calculate"),
          loading: t("loading"),
          privacy: t("privacy"),
          unavailable: t("unavailable"),
          ascendant: t("ascendant"),
          moonSign: t("moonSign"),
          tithi: t("tithi"),
          nakshatra: t("nakshatra"),
          planets: t("planets"),
          planet: t("planet"),
          sign: t("sign"),
          house: t("house"),
          chart: t("chart"),
          interpretation: t("interpretation"),
          ascendantMeaning: t("ascendantMeaning"),
          ascendantDescription: t("ascendantDescription"),
          moonMeaning: t("moonMeaning"),
          moonDescription: t("moonDescription"),
          planetNames: {
            Sun: t("sun"),
            Moon: t("moon"),
            Mercury: t("mercury"),
            Venus: t("venus"),
            Mars: t("mars"),
            Jupiter: t("jupiter"),
            Saturn: t("saturn"),
            Rahu: t("rahu"),
            Ketu: t("ketu"),
          },
        }}
      />
    </article>
  );
}
