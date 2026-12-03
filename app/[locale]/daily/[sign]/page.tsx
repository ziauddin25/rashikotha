import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, Gem, Orbit, Sparkles } from "lucide-react";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import { zodiacSigns } from "@/src/constants/signs";
import {
  formatDate,
  getDhakaDate,
  type AppLocale,
} from "@/src/lib/i18n-format";
import { Link } from "@/src/i18n/navigation";

export const instant = false;

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function isDateString(value: string | string[] | undefined): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function generateStaticParams() {
  return zodiacSigns.map((sign) => ({ sign: sign.slug }));
}

export default async function DailySignPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; sign: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { locale, sign: slug } = await params;
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (!sign) notFound();

  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();
  const today = getDhakaDate();
  const requestedDate = (await searchParams).date;
  const selectedDate = isDateString(requestedDate) ? requestedDate : today;
  const yesterday = shiftDate(today, -1);
  const tomorrow = shiftDate(today, 1);
  const name =
    appLocale === "bn" ? sign.bn : appLocale === "hi" ? sign.hi : sign.en;
  const dates =
    appLocale === "bn"
      ? sign.dates
      : appLocale === "hi"
        ? sign.datesHi
        : sign.datesEn;
  const t = await getTranslations("daily");
  const common = await getTranslations("common");
  const periods = [
    { key: "daily", href: `/daily/${slug}` },
    { key: "weekly", href: `/weekly/${slug}` },
    { key: "monthly", href: `/monthly/${slug}` },
    { key: "yearly", href: `/yearly/${slug}` },
  ] as const;
  const days = [
    {
      key: "yesterday",
      date: yesterday,
      href: `/daily/${slug}?date=${yesterday}`,
    },
    { key: "today", date: today, href: `/daily/${slug}` },
    {
      key: "tomorrow",
      date: tomorrow,
      href: `/daily/${slug}?date=${tomorrow}`,
    },
  ] as const;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="hero-gradient px-6 py-8 text-center text-white md:px-10 md:py-10">
          <p className="text-small font-semibold uppercase tracking-[0.18em] text-amber-100">
            {sign.en} · {dates}
          </p>
          <span
            className="mx-auto mt-5 grid size-16 place-items-center rounded-full border border-white/20 bg-white/10 text-4xl"
            aria-hidden="true"
          >
            {sign.symbol}
          </span>
          <h1 className="mt-4 text-display font-bold leading-tight">
            {t("title", { sign: name })}
          </h1>
          <p className="mt-2 text-small text-white/75">
            {name} · {sign.en}
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-small text-white/85">
            <CalendarDays className="size-4" aria-hidden="true" />
            {formatDate(new Date(`${selectedDate}T00:00:00.000Z`), appLocale)}
          </p>
        </div>

        <div className="border-t border-border p-3 md:p-4">
          <nav
            aria-label={t("dayNavigation")}
            className="flex flex-wrap justify-center gap-2"
          >
            {days.map((day) => (
              <Link
                key={day.key}
                href={day.href}
                locale={appLocale}
                aria-current={selectedDate === day.date ? "date" : undefined}
                className={
                  selectedDate === day.date
                    ? "flex min-h-10 items-center rounded-xl bg-accent px-4 text-small font-semibold text-accent-foreground"
                    : "flex min-h-10 items-center rounded-xl px-4 text-small font-semibold text-muted-foreground transition hover:bg-secondary hover:text-primary"
                }
              >
                {t(day.key)}
              </Link>
            ))}
          </nav>
          <nav
            aria-label={t("periodNavigation")}
            className="mt-2 flex flex-wrap justify-center gap-2 border-t border-border pt-3"
          >
            {periods.map((period) => (
              <Link
                key={period.key}
                href={period.href}
                locale={appLocale}
                aria-current={period.key === "daily" ? "page" : undefined}
                className={
                  period.key === "daily"
                    ? "flex min-h-10 items-center rounded-xl bg-primary px-4 text-small font-semibold text-primary-foreground"
                    : "flex min-h-10 items-center rounded-xl px-4 text-small font-semibold text-muted-foreground transition hover:bg-secondary hover:text-primary"
                }
              >
                {common(period.key)}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <DailyHoroscope
        slug={slug}
        locale={appLocale}
        period="daily"
        date={selectedDate}
        labels={{
          loading: t("loading"),
          unavailable: t("unavailable"),
          summary: t("summary"),
          luckyNumber: t("luckyNumber"),
          luckyColor: t("luckyColor"),
          luckyDirection: t("luckyDirection"),
          advice: t("advice"),
          caution: t("caution"),
          ruler: t("ruler"),
          gemstone: t("gemstone"),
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

      <section className="mt-12 grid gap-5 lg:grid-cols-[1fr_320px]">
        <article className="rounded-2xl border border-border bg-card p-6 md:p-7">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <Orbit className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-h2 font-semibold">
                {t("profileTitle", { sign: name })}
              </h2>
              <p className="mt-2 max-w-[62ch] text-small leading-6 text-muted-foreground">
                {t("profileDescription", { sign: name })}
              </p>
              <Link
                href={`/zodiac/${slug}`}
                locale={appLocale}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-secondary px-4 text-small font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
              >
                {t("profileLink")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
        <aside className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-h3 font-semibold">{t("luckyTitle")}</h2>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {t("luckyDescription")}
          </p>
          <Link
            href="/lucky"
            locale={appLocale}
            className="mt-3 inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
          >
            <Gem className="size-4" aria-hidden="true" />
            {t("luckyLink")}
          </Link>
        </aside>
      </section>

      <section className="mt-12" aria-labelledby="other-signs">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="other-signs" className="text-h2 font-semibold">
            {t("otherSigns")}
          </h2>
          <Link
            href="/compatibility"
            locale={appLocale}
            className="inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {t("compatibilityLink")}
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
