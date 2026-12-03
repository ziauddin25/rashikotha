import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, CalendarDays, Orbit } from "lucide-react";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import { SignArtwork } from "@/src/components/horoscope/sign-artwork";
import { SkyTable } from "@/src/components/horoscope/sky-table";
import { ShareCardBlock } from "@/src/components/horoscope/share-card-block";
import { HoroscopeJsonLd } from "@/src/components/horoscope/horoscope-json-ld";
import { zodiacSigns } from "@/src/constants/signs";
import { compatibleSigns } from "@/src/constants/compatible-signs";
import { Link } from "@/src/i18n/navigation";
import {
  calculateSkyFactsBySign,
  DHAKA_OBSERVER,
  type ZodiacSignName,
} from "@/src/lib/astro";
import type { AppLocale } from "@/src/lib/i18n-format";
import {
  addDateDays,
  buildHoroscopeNavigation,
  resolveHoroscopeDateRange,
  type HoroscopePeriod,
  type HoroscopeDateRange,
} from "@/src/lib/horoscope/dates";
import { getHoroscopeData } from "@/src/lib/horoscope/service";
import type { HoroscopePageData } from "@/src/lib/horoscope/service";

const localeTags: Record<AppLocale, string> = {
  bn: "bn-BD",
  en: "en-US",
  hi: "hi-IN",
};

const rulers: Record<string, string> = {
  aries: "Mars",
  taurus: "Venus",
  gemini: "Mercury",
  cancer: "Moon",
  leo: "Sun",
  virgo: "Mercury",
  libra: "Venus",
  scorpio: "Mars",
  sagittarius: "Jupiter",
  capricorn: "Saturn",
  aquarius: "Saturn",
  pisces: "Jupiter",
};

const rulerTranslations: Record<AppLocale, Record<string, string>> = {
  bn: {
    Mars: "মঙ্গল",
    Venus: "শুক্র",
    Mercury: "বুধ",
    Moon: "চন্দ্র",
    Sun: "সূর্য",
    Jupiter: "বৃহস্পতি",
    Saturn: "শনি",
  },
  en: {},
  hi: {
    Mars: "मंगल",
    Venus: "शुक्र",
    Mercury: "बुध",
    Moon: "चंद्र",
    Sun: "सूर्य",
    Jupiter: "बृहस्पति",
    Saturn: "शनि",
  },
};

const elementTranslations: Record<AppLocale, Record<string, string>> = {
  bn: { fire: "অগ্নি", earth: "পৃথিবী", air: "বায়ু", water: "জল" },
  en: { fire: "Fire", earth: "Earth", air: "Air", water: "Water" },
  hi: { fire: "अग्नि", earth: "पृथ्वी", air: "वायु", water: "जल" },
};

const transliterations: Record<string, string> = {
  aries: "Mesha",
  taurus: "Brishabha",
  gemini: "Mithun",
  cancer: "Karkat",
  leo: "Singha",
  virgo: "Kanya",
  libra: "Tula",
  scorpio: "Brishchik",
  sagittarius: "Dhanu",
  capricorn: "Makar",
  aquarius: "Kumbha",
  pisces: "Meen",
};

function formatRange(
  period: HoroscopePeriod,
  start: string,
  end: string,
  locale: AppLocale,
) {
  const dateOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const startDate = new Date(`${start}T06:00:00.000Z`);
  if (period === "daily") {
    return new Intl.DateTimeFormat(localeTags[locale], {
      ...dateOptions,
      weekday: "long",
    }).format(startDate);
  }
  if (period === "weekly") {
    const formatter = new Intl.DateTimeFormat(localeTags[locale], dateOptions);
    return `${formatter.format(startDate)} – ${formatter.format(new Date(`${end}T06:00:00.000Z`))}`;
  }
  if (period === "monthly") {
    return new Intl.DateTimeFormat(localeTags[locale], {
      timeZone: "Asia/Dhaka",
      month: "long",
      year: "numeric",
    }).format(startDate);
  }
  return new Intl.NumberFormat(localeTags[locale], {
    useGrouping: false,
  }).format(Number(start.slice(0, 4)));
}

export async function SignHoroscopePage({
  locale,
  slug,
  period,
  selector,
}: {
  locale: string;
  slug: string;
  period: HoroscopePeriod;
  selector?: string;
}) {
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (!sign || !["bn", "en", "hi"].includes(locale)) notFound();
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();
  let range: HoroscopeDateRange;
  try {
    range = resolveHoroscopeDateRange(period, selector);
  } catch {
    notFound();
  }
  const t = await getTranslations("daily");
  const common = await getTranslations("common");
  const kundli = await getTranslations("kundli");
  const navigation = buildHoroscopeNavigation(period, slug, range);
  let data: HoroscopePageData | null = null;
  try {
    data = await getHoroscopeData({
      locale: appLocale,
      period,
      slug,
      selector,
    });
  } catch {
    data = null;
  }
  const skyFacts = calculateSkyFactsBySign(
    new Date(`${range.start}T06:00:00.000Z`),
    DHAKA_OBSERVER,
  )[sign.en as ZodiacSignName];
  const name =
    appLocale === "bn" ? sign.bn : appLocale === "hi" ? sign.hi : sign.en;
  const selectedDay =
    range.start === range.currentStart
      ? "today"
      : range.start === addDateDays(range.currentStart, -1)
        ? "yesterday"
        : range.start === addDateDays(range.currentStart, 1)
          ? "tomorrow"
          : undefined;
  const titleKey =
    period === "daily"
      ? selectedDay === "tomorrow"
        ? "tomorrowTitle"
        : selectedDay === "yesterday"
          ? "yesterdayTitle"
          : selectedDay === "today"
            ? "todayTitle"
            : "title"
      : `${period}Title`;
  const readingKey =
    period === "daily"
      ? selectedDay === "tomorrow"
        ? "tomorrowReading"
        : selectedDay === "yesterday"
          ? "yesterdayReading"
          : selectedDay === "today"
            ? "todayReading"
            : "summary"
      : `${period}Reading`;
  const periodTabs = [
    {
      key: "today",
      href: navigation.periods.daily,
      current: period === "daily" && selectedDay !== "tomorrow",
    },
    {
      key: "tomorrow",
      href: navigation.periods.tomorrow,
      current: period === "daily" && selectedDay === "tomorrow",
    },
    {
      key: "weekly",
      href: navigation.periods.weekly,
      current: period === "weekly",
    },
    {
      key: "monthly",
      href: navigation.periods.monthly,
      current: period === "monthly",
    },
    {
      key: "yearly",
      href: navigation.periods.yearly,
      current: period === "yearly",
    },
  ] as const;
  const dateLabel = formatRange(period, range.start, range.end, appLocale);
  const localePrefix = appLocale === "bn" ? "" : `/${appLocale}`;
  const pagePath = `${localePrefix}/${period}/${slug}${selector ? `/${selector}` : ""}`;
  const absolutePageUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com"}${pagePath}`;
  const title = t(titleKey, { sign: name });
  const ruler = rulers[slug];
  const relatedLinks = [
    { href: `/zodiac/${slug}`, label: t("profileLink") },
    { href: "/lucky", label: t("luckyLink") },
    { href: "/compatibility", label: t("compatibilityLink") },
    ...(["weekly", "monthly", "yearly"] as const)
      .filter((item) => item !== period)
      .map((item) => ({ href: `/${item}/${slug}`, label: common(item) })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <nav
        aria-label={t("breadcrumbs")}
        className="mb-5 text-small text-muted-foreground"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" locale={appLocale} className="hover:text-primary">
              {common("home")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/${period}`}
              locale={appLocale}
              className="hover:text-primary"
            >
              {common(period)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-foreground">
            {name}
          </li>
        </ol>
      </nav>

      <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="hero-gradient px-5 py-7 text-center text-white md:px-10 md:py-9">
          <p className="text-small font-semibold uppercase tracking-[0.14em] text-amber-100">
            {sign.en} · {sign.datesEn}
          </p>
          <h1 className="mt-3 text-display font-bold leading-tight">{title}</h1>
          <p className="mt-2 text-small text-white/80">
            {transliterations[slug]} Rashi · {sign.en}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-small">
              {elementTranslations[appLocale][sign.element]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-small">
              <Orbit className="size-3.5" aria-hidden="true" />
              {t("ruler")}: {rulerTranslations[appLocale][ruler] ?? ruler}
            </span>
          </div>
          <p className="mt-4 inline-flex items-center gap-2 text-small text-white/85">
            <CalendarDays className="size-4" aria-hidden="true" />
            {dateLabel}
          </p>
        </div>

        <nav
          aria-label={t("periodNavigation")}
          className="sticky top-0 z-20 border-t border-border bg-card/95 p-2 backdrop-blur md:p-3"
        >
          <ul className="flex snap-x snap-mandatory flex-nowrap gap-2 overflow-x-auto whitespace-nowrap">
            {periodTabs.map((item) => (
              <li key={item.key} className="shrink-0 snap-start">
                <Link
                  href={item.href}
                  locale={appLocale}
                  aria-current={item.current ? "page" : undefined}
                  className={
                    item.current
                      ? "inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-small font-semibold text-primary-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      : "inline-flex min-h-10 items-center rounded-full px-5 text-small font-semibold text-muted-foreground transition hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  }
                >
                  {item.key === "weekly" ||
                  item.key === "monthly" ||
                  item.key === "yearly"
                    ? common(item.key)
                    : t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {period === "daily" ? (
        <nav
          aria-label={t("dayNavigation")}
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
        >
          {range.start > addDateDays(range.currentStart, -30) ? (
            <Link
              href={navigation.prev.url}
              locale={appLocale}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-small font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("previousDay")}
            </Link>
          ) : (
            <span aria-hidden="true" className="min-w-20" />
          )}
          <span className="text-center text-small font-semibold">
            {dateLabel}
          </span>
          {range.start < addDateDays(range.currentStart, 7) ? (
            <Link
              href={navigation.next.url}
              locale={appLocale}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-small font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t("nextDay")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span aria-hidden="true" className="min-w-20" />
          )}
        </nav>
      ) : (
        <nav
          aria-label={t("periodStepper")}
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
        >
          <Link
            href={navigation.prev.url}
            locale={appLocale}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-small font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t("previousPeriod")}
          </Link>
          <span className="text-center text-small font-semibold">
            {dateLabel}
          </span>
          <Link
            href={navigation.next.url}
            locale={appLocale}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-small font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("nextPeriod")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </nav>
      )}

      <SignArtwork slug={slug} alt={t("artworkAlt", { sign: name })} />

      <DailyHoroscope
        locale={appLocale}
        period={period}
        moreLinks={relatedLinks}
        data={data}
        labels={{
          loading: t("loading"),
          unavailable: t("unavailable"),
          retry: t("retry"),
          summary: t(readingKey),
          ratingsTitle: t("ratingsTitle"),
          relationship: t("relationship"),
          luckyTitle: t("luckyTitle"),
          moreTitle: t("moreTitle"),
          moodRating: t("moodRating"),
          bestDates: t("bestDates"),
          carefulDates: t("carefulDates"),
          keyMonths: t("keyMonths"),
          monthRating: t("monthRating"),
          luckyNumber: t("luckyNumber"),
          luckyColor: t("luckyColor"),
          luckyDirection: t("luckyDirection"),
          luckyDays: t("luckyDays"),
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

      <section
        className="mt-10 rounded-2xl border border-border bg-card p-5 md:p-7"
        aria-labelledby="daily-planets-title"
      >
        <h2 id="daily-planets-title" className="text-h2 font-semibold">
          {t("planetaryTitle")}
        </h2>
        <p className="mt-2 text-small text-muted-foreground">
          {t("planetaryDescription")}
        </p>
        <SkyTable
          facts={skyFacts}
          locale={appLocale}
          labels={{
            caption: t("planetaryTitle"),
            weekday: t("weekday"),
            tithi: t("tithi"),
            moon: t("moonPosition"),
            phase: t("moonPhase"),
            planet: kundli("planet"),
            sign: kundli("sign"),
            house: t("houseFromSign"),
            degree: t("degree"),
            paksha: {
              Shukla: t("brightFortnight"),
              Krishna: t("darkFortnight"),
            },
            tithiNames: t.raw("tithiNames") as Record<string, string>,
            moonPhaseNames: t.raw("moonPhaseNames") as Record<string, string>,
            planetNames: {
              Sun: kundli("sun"),
              Moon: kundli("moon"),
              Mercury: kundli("mercury"),
              Venus: kundli("venus"),
              Mars: kundli("mars"),
              Jupiter: kundli("jupiter"),
              Saturn: kundli("saturn"),
              Rahu: kundli("rahu"),
              Ketu: kundli("ketu"),
            },
          }}
        />
      </section>

      <ShareCardBlock
        imageUrl={`/api/v1/card/${period}/${appLocale}/${range.start}/${slug}`}
        pageUrl={`${process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com"}${appLocale === "bn" ? "" : `/${appLocale}`}/${period}/${slug}${selector ? `/${selector}` : ""}`}
        title={`${name} · ${dateLabel}`}
        labels={{
          title: t("shareTitle"),
          download: t("shareDownload"),
          share: t("shareButton"),
          copy: t("copyLink"),
          copied: t("copiedLink"),
        }}
      />

      <HoroscopeJsonLd
        headline={title}
        description={(data?.reading ?? title)
          .split(/(?<=[.!?।])\s+/u)
          .slice(0, 2)
          .join(" ")}
        url={absolutePageUrl}
        periodUrl={`${process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com"}${localePrefix}/${period}`}
        homeLabel={common("home")}
        periodLabel={common(period)}
        signLabel={name}
      />

      <section className="mt-8 rounded-2xl border border-border bg-card p-5 md:p-7">
        <h2 className="text-h2 font-semibold">
          {t("profileSectionTitle", { sign: name })}
        </h2>
        <p className="mt-2 text-small text-muted-foreground">
          {t("profileSectionBody", { sign: name })}
        </p>
        <Link
          href={`/zodiac/${slug}`}
          locale={appLocale}
          className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-small font-semibold text-primary-foreground"
        >
          {t("profileLink")}
        </Link>
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-card p-5 md:p-7">
        <h2 className="text-h2 font-semibold">{t("compatibleSignsTitle")}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(compatibleSigns[slug] ?? []).map((match) => {
            const matchSign = zodiacSigns.find((item) => item.slug === match)!;
            const matchName =
              appLocale === "bn"
                ? matchSign.bn
                : appLocale === "hi"
                  ? matchSign.hi
                  : matchSign.en;
            return (
              <Link
                key={match}
                href={navigation.otherSign(match)}
                locale={appLocale}
                className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:border-primary/30 hover:text-primary"
              >
                {matchName}
              </Link>
            );
          })}
        </div>
      </section>

      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        {t("disclaimer")}
      </p>

      <section className="mt-10" aria-labelledby="other-signs-title">
        <h2 id="other-signs-title" className="text-h2 font-semibold">
          {t("otherSignsForPeriod", { period: common(period) })}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {zodiacSigns
            .filter((item) => item.slug !== slug)
            .map((item) => {
              const itemName =
                appLocale === "bn"
                  ? item.bn
                  : appLocale === "hi"
                    ? item.hi
                    : item.en;
              return (
                <Link
                  key={item.slug}
                  href={navigation.otherSign(item.slug)}
                  locale={appLocale}
                  className="flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-3 text-small font-semibold transition hover:border-primary/30 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span aria-hidden="true">{item.symbol}</span>
                  {itemName}
                </Link>
              );
            })}
        </div>
      </section>
    </div>
  );
}

export function SignHoroscopeBoundary(props: {
  locale: string;
  slug: string;
  period: HoroscopePeriod;
  selector?: string;
}) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="mx-auto max-w-6xl space-y-5 px-4 py-8 md:px-6 md:py-12"
        >
          <div className="h-64 animate-pulse rounded-3xl bg-secondary" />
          <div className="h-12 animate-pulse rounded-full bg-secondary" />
          <div className="aspect-[16/9] animate-pulse rounded-3xl bg-secondary" />
          <div className="h-52 animate-pulse rounded-2xl bg-secondary" />
        </div>
      }
    >
      <SignHoroscopePage {...props} />
    </Suspense>
  );
}
