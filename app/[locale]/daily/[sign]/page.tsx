import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import { zodiacSigns } from "@/src/constants/signs";
import type { AppLocale } from "@/src/lib/i18n-format";

export function generateStaticParams() {
  return zodiacSigns.map((sign) => ({ sign: sign.slug }));
}

export default async function DailySignPage({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign: slug } = await params;
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (!sign) notFound();

  const appLocale = locale as AppLocale;
  const name =
    appLocale === "bn" ? sign.bn : appLocale === "hi" ? sign.hi : sign.en;
  const dates =
    appLocale === "bn"
      ? sign.dates
      : appLocale === "hi"
        ? sign.datesHi
        : sign.datesEn;
  setRequestLocale(locale);
  const t = await getTranslations("daily");

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <div className="mt-3 flex items-center gap-4">
          <span
            className="grid size-16 place-items-center rounded-full bg-secondary text-4xl text-primary"
            aria-hidden="true"
          >
            {sign.symbol}
          </span>
          <div>
            <h1 className="text-display font-bold">
              {t("title", { sign: name })}
            </h1>
            <p className="text-small text-muted-foreground">{dates}</p>
          </div>
        </div>
      </header>
      <DailyHoroscope
        slug={slug}
        locale={appLocale}
        labels={{
          loading: t("loading"),
          unavailable: t("unavailable"),
          summary: t("summary"),
          luckyNumber: t("luckyNumber"),
          luckyColor: t("luckyColor"),
          categories: {
            love: t("love"),
            career: t("career"),
            money: t("money"),
            health: t("health"),
            family: t("family"),
          },
          ratings: t("ratings"),
        }}
      />
      <p className="mt-8 text-xs text-muted-foreground">{t("disclaimer")}</p>
    </article>
  );
}
