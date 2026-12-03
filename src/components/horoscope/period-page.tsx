import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import { zodiacSigns } from "@/src/constants/signs";
import type { AppLocale } from "@/src/lib/i18n-format";

export type HoroscopePeriod = "weekly" | "monthly" | "yearly";

export async function HoroscopePeriodIndex({
  locale,
  period,
}: {
  locale: string;
  period: HoroscopePeriod;
}) {
  setRequestLocale(locale);
  const common = await getTranslations("common");
  const daily = await getTranslations("daily");
  const appLocale = locale as AppLocale;
  return (
    <article className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">
          {common(period)}
        </p>
        <h1 className="mt-2 text-display font-bold">{common(period)}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {daily("disclaimer")}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {zodiacSigns.map((sign) => {
          const name =
            appLocale === "bn"
              ? sign.bn
              : appLocale === "hi"
                ? sign.hi
                : sign.en;
          return (
            <Link
              key={sign.slug}
              href={`/${period}/${sign.slug}`}
              locale={appLocale}
              className="rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40"
            >
              <span className="text-3xl" aria-hidden="true">
                {sign.symbol}
              </span>
              <span className="mt-3 block text-h3 font-semibold">{name}</span>
            </Link>
          );
        })}
      </div>
    </article>
  );
}

export async function HoroscopePeriodDetail({
  locale,
  period,
  slug,
}: {
  locale: string;
  period: HoroscopePeriod;
  slug: string;
}) {
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (!sign) notFound();
  setRequestLocale(locale);
  const appLocale = locale as AppLocale;
  const name =
    appLocale === "bn" ? sign.bn : appLocale === "hi" ? sign.hi : sign.en;
  const dates =
    appLocale === "bn"
      ? sign.dates
      : appLocale === "hi"
        ? sign.datesHi
        : sign.datesEn;
  const common = await getTranslations("common");
  const daily = await getTranslations("daily");
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <p className="text-small font-semibold text-primary">
          {common(period)}
        </p>
        <div className="mt-3 flex items-center gap-4">
          <span
            className="grid size-16 place-items-center rounded-full bg-secondary text-4xl text-primary"
            aria-hidden="true"
          >
            {sign.symbol}
          </span>
          <div>
            <h1 className="text-display font-bold">
              {name} · {common(period)}
            </h1>
            <p className="text-small text-muted-foreground">{dates}</p>
          </div>
        </div>
      </header>
      <DailyHoroscope
        slug={slug}
        locale={appLocale}
        period={period}
        labels={{
          loading: daily("loading"),
          unavailable: daily("unavailable"),
          summary: daily("summary"),
          luckyNumber: daily("luckyNumber"),
          luckyColor: daily("luckyColor"),
          categories: {
            love: daily("love"),
            career: daily("career"),
            money: daily("money"),
            health: daily("health"),
            family: daily("family"),
          },
          ratings: daily("ratings"),
        }}
      />
      <p className="mt-8 text-xs text-muted-foreground">
        {daily("disclaimer")}
      </p>
    </article>
  );
}
