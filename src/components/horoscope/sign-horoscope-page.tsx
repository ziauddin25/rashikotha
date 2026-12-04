import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DailyHoroscope } from "@/src/components/horoscope/daily-horoscope";
import {
  DailyHoroscopeHero,
  type HeroPeriodTab,
} from "@/src/components/horoscope/daily-horoscope-hero";
import { ZodiacImage } from "@/src/components/horoscope/zodiac-image";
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
  datesLabel,
  artworkAlt,
}: {
  locale: string;
  slug: string;
  period: HoroscopePeriod;
  selector?: string;
  datesLabel: string;
  artworkAlt: string;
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
  const localizedSignDates =
    appLocale === "bn"
      ? sign.dates
      : appLocale === "hi"
        ? sign.datesHi
        : sign.datesEn;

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

  const periodTabs: HeroPeriodTab[] = [
    {
      key: "today",
      href: navigation.periods.daily,
      label: t("today"),
      current: period === "daily" && selectedDay !== "tomorrow",
    },
    {
      key: "tomorrow",
      href: navigation.periods.tomorrow,
      label: t("tomorrow"),
      current: period === "daily" && selectedDay === "tomorrow",
    },
    {
      key: "weekly",
      href: navigation.periods.weekly,
      label: common("weekly"),
      current: period === "weekly",
    },
    {
      key: "monthly",
      href: navigation.periods.monthly,
      label: common("monthly"),
      current: period === "monthly",
    },
    {
      key: "yearly",
      href: navigation.periods.yearly,
      label: common("yearly"),
      current: period === "yearly",
    },
  ];

  const dateLabel = formatRange(period, range.start, range.end, appLocale);
  const localePrefix = appLocale === "bn" ? "" : `/${appLocale}`;
  const pagePath = `${localePrefix}/${period}/${slug}${selector ? `/${selector}` : ""}`;
  const absolutePageUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com"}${pagePath}`;
  const title = t(titleKey, { sign: name });
  const ruler = rulers[slug];

  const tithiNames = t.raw("tithiNames") as Record<string, string>;
  const tithiQualities = t.raw("tithiQualities") as Record<string, string>;
  const moonPhaseNames = t.raw("moonPhaseNames") as Record<string, string>;
  const aspectNames = t.raw("aspectNames") as Record<string, string>;
  const directionNames = t.raw("directionNames") as Record<string, string>;
  const gemNames = t.raw("gemNames") as Record<string, string>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <DailyHoroscopeHero
        locale={appLocale}
        slug={slug}
        symbol={sign.symbol}
        name={name}
        nameEn={sign.en}
        transliteration={transliterations[slug]}
        elementKey={sign.element}
        elementLabel={elementTranslations[appLocale][sign.element]}
        rulerTitle={t("ruler")}
        rulerLabel={rulerTranslations[appLocale][ruler] ?? ruler}
        datesLabel={localizedSignDates}
        dateLabel={dateLabel}
        title={title}
        introLine={t("heroIntro", { sign: name })}
        artworkAlt={t("artworkAlt", { sign: name })}
        periodNavLabel={t("periodNavigation")}
        periodTabs={periodTabs}
        profileHref={`/zodiac/${slug}`}
        profileLabel={t("profileLink")}
        compatibilityHref="/compatibility"
        compatibilityLabel={t("compatibilityLink")}
      />

      {period !== "daily" ? (
        <nav
          aria-label={t("periodStepper")}
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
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
      ) : null}
      
      <div className="mx-auto w-full max-w-md lg:max-w-none">
        <ZodiacImage
            slug={slug}
            alt={artworkAlt}
            caption={`${name} · ${datesLabel}`}
            preload
        />
      </div>

      <DailyHoroscope
        locale={appLocale}
        period={period}
        dateLabel={dateLabel}
        sky={skyFacts}
        data={data}
        labels={{
          unavailable: t("unavailable"),
          retry: t("retry"),
          summary: t(readingKey),
          overviewHighlights: t("overviewHighlights"),
          ratingsTitle: t("ratingsTitle"),
          relationship: t("relationship"),
          luckyTitle: t("luckyTitle"),
          luckyNumber: t("luckyNumber"),
          luckyColor: t("luckyColor"),
          luckyDirection: t("luckyDirection"),
          luckyDays: t("luckyDays"),
          caution: t("caution"),
          gemstone: t("gemstone"),
          highlightsTitle: t("highlightsTitle"),
          skySnapshotTitle: t("skySnapshotTitle"),
          tithi: t("tithi"),
          moon: t("moonPosition"),
          phase: t("moonPhase"),
          moodRating: t("moodRating"),
          bestDates: t("bestDates"),
          carefulDates: t("carefulDates"),
          keyMonths: t("keyMonths"),
          monthRating: t("monthRating"),
          categories: {
            love: t("love"),
            career: t("career"),
            money: t("money"),
            health: t("health"),
            family: t("family"),
          },
          categoryTitles: {
            love: t("loveTitle"),
            career: t("careerTitle"),
            money: t("moneyTitle"),
            health: t("healthTitle"),
            family: t("familyTitle"),
          },
          paksha: {
            Shukla: t("brightFortnight"),
            Krishna: t("darkFortnight"),
          },
          tithiNames,
          moonPhaseNames,
          directionNames,
          gemNames,
        }}
      />

      <section
        className="mt-10 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8"
        aria-labelledby="daily-planets-title"
      >
        <h2 id="daily-planets-title" className="text-h2 font-semibold">
          {t("planetaryTitle")}
        </h2>
        <p className="mt-1.5 text-small text-muted-foreground">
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
            moonAspects: t("moonAspects"),
            phase: t("moonPhase"),
            house: t("houseFromSign"),
            rulerDay: t("rulerDay"),
            retrograde: t("retrograde"),
            moonAspectNone: t("moonAspectNone"),
            paksha: {
              Shukla: t("brightFortnight"),
              Krishna: t("darkFortnight"),
            },
            tithiNames,
            tithiQualities,
            moonPhaseNames,
            aspectNames,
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
        imageUrl={`/api/v1/card/${period}/${appLocale}/${range.start}/${slug}?v=3`}
        pageUrl={absolutePageUrl}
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

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-border bg-card p-6 md:p-7">
          <h2 className="text-h2 font-semibold">
            {t("profileSectionTitle", { sign: name })}
          </h2>
          <p className="mt-2 text-small leading-6 text-muted-foreground">
            {t("profileSectionBody", { sign: name })}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href={`/zodiac/${slug}`}
              locale={appLocale}
              className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-small font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {t("profileLink")}
            </Link>
            <Link
              href="/lucky"
              locale={appLocale}
              className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold transition hover:bg-secondary"
            >
              {t("luckyLink")}
            </Link>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 md:p-7">
          <h2 className="text-h2 font-semibold">{t("compatibleSignsTitle")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(compatibleSigns[slug] ?? []).map((match) => {
              const matchSign = zodiacSigns.find(
                (item) => item.slug === match,
              )!;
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
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-small font-semibold transition hover:border-primary/30 hover:text-primary"
                >
                  <span aria-hidden="true">{matchSign.symbol}</span>
                  {matchName}
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <p className="mt-8 border-t border-border/70 pt-5 text-xs leading-5 text-muted-foreground">
        {t("disclaimer")}
      </p>

      <section className="mt-8" aria-labelledby="other-signs-title">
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
          className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6 md:py-12"
        >
          <div className="h-80 animate-pulse rounded-3xl bg-secondary" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <div className="h-56 animate-pulse rounded-3xl bg-secondary" />
              <div className="h-96 animate-pulse rounded-3xl bg-secondary" />
            </div>
            <div className="space-y-6">
              <div className="h-64 animate-pulse rounded-2xl bg-secondary" />
              <div className="h-64 animate-pulse rounded-2xl bg-secondary" />
            </div>
          </div>
        </div>
      }
    >
      <SignHoroscopePage {...props} />
    </Suspense>
  );
}
