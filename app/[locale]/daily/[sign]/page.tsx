import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { ArrowRight, CalendarDays } from "lucide-react";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import { zodiacSigns } from "@/src/constants/signs";
import { formatDate, type AppLocale } from "@/src/lib/i18n-format";
import { Link } from "@/src/i18n/navigation";

export const instant = false;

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
  await connection();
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
  const common = await getTranslations("common");
  const periods = [
    { key: "daily", href: `/daily/${slug}` },
    { key: "weekly", href: `/weekly/${slug}` },
    { key: "monthly", href: `/monthly/${slug}` },
    { key: "yearly", href: `/yearly/${slug}` },
  ] as const;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <header className="rounded-3xl border border-border bg-card p-6 shadow-card md:p-9">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span
            className="grid size-16 place-items-center rounded-full bg-secondary text-4xl text-primary"
            aria-hidden="true"
          >
            {sign.symbol}
          </span>
          <div>
            <h1 className="text-display font-bold leading-tight">
              {t("title", { sign: name })}
            </h1>
            <p className="mt-1 text-small text-muted-foreground">{dates}</p>
          </div>
        </div>
        <p className="mt-5 inline-flex items-center gap-2 text-small text-muted-foreground">
          <CalendarDays className="size-4" aria-hidden="true" />
          {formatDate(new Date(), appLocale)}
        </p>
      </header>
      <nav
        aria-label={t("periodNavigation")}
        className="mt-5 flex gap-2 overflow-x-auto rounded-2xl border border-border bg-card p-2"
      >
        {periods.map((period) => (
          <Link
            key={period.key}
            href={period.href}
            locale={appLocale}
            aria-current={period.key === "daily" ? "page" : undefined}
            className={
              period.key === "daily"
                ? "flex min-h-10 shrink-0 items-center rounded-xl bg-primary px-4 text-small font-semibold text-primary-foreground"
                : "flex min-h-10 shrink-0 items-center rounded-xl px-4 text-small font-semibold text-muted-foreground transition hover:bg-secondary hover:text-primary"
            }
          >
            {common(period.key)}
          </Link>
        ))}
      </nav>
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
      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        {t("disclaimer")}
      </p>

      <section className="mt-12" aria-labelledby="other-signs">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="other-signs" className="text-h2 font-semibold">
            {t("otherSigns")}
          </h2>
          <Link
            href="/lucky"
            locale={appLocale}
            className="inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
          >
            {t("luckyDetails")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {zodiacSigns.map((otherSign) => {
            const otherName =
              appLocale === "bn"
                ? otherSign.bn
                : appLocale === "hi"
                  ? otherSign.hi
                  : otherSign.en;
            return (
              <Link
                key={otherSign.slug}
                href={`/daily/${otherSign.slug}`}
                locale={appLocale}
                aria-current={otherSign.slug === slug ? "page" : undefined}
                className={
                  otherSign.slug === slug
                    ? "flex min-h-12 items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 text-small font-semibold text-primary"
                    : "flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-3 text-small font-semibold transition hover:border-primary/30 hover:text-primary"
                }
              >
                <span aria-hidden="true">{otherSign.symbol}</span>
                {otherName}
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
