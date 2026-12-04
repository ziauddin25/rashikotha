import type { SkyFacts } from "@/src/lib/astro";
import type { HoroscopePageData } from "@/src/lib/horoscope/service";
import type { AppLocale } from "@/src/lib/i18n-format";
import { DailyHighlights } from "@/src/components/horoscope/daily-highlights";
import {
  HoroscopeCategorySection,
  type HoroscopeCategoryItem,
} from "@/src/components/horoscope/horoscope-category-section";
import { HoroscopeOverview } from "@/src/components/horoscope/horoscope-overview";
import { LuckyElements } from "@/src/components/horoscope/lucky-elements";
import { PeriodSpecificReading } from "@/src/components/horoscope/period-specific-reading";
import { RetryHoroscope } from "@/src/components/horoscope/retry-horoscope";

function periodContent(
  data: HoroscopePageData,
  period: "daily" | "weekly" | "monthly" | "yearly",
) {
  if (period === "weekly") return data.content.weekly;
  if (period === "monthly") return data.content.monthly;
  if (period === "yearly") return data.content.yearly;
  return undefined;
}

export function DailyHoroscope({
  locale,
  period = "daily",
  dateLabel,
  sky,
  data,
  labels,
}: {
  locale: AppLocale;
  period?: "daily" | "weekly" | "monthly" | "yearly";
  dateLabel: string;
  sky: SkyFacts;
  data: HoroscopePageData | null;
  labels: {
    unavailable: string;
    retry: string;
    summary: string;
    overviewHighlights: string;
    ratingsTitle: string;
    relationship: string;
    luckyTitle: string;
    luckyNumber: string;
    luckyColor: string;
    luckyDirection: string;
    luckyDays: string;
    caution: string;
    gemstone: string;
    highlightsTitle: string;
    skySnapshotTitle: string;
    tithi: string;
    moon: string;
    phase: string;
    moodRating: string;
    bestDates: string;
    carefulDates: string;
    keyMonths: string;
    monthRating: string;
    categories: {
      love: string;
      career: string;
      money: string;
      health: string;
      family: string;
    };
    categoryTitles: {
      love: string;
      career: string;
      money: string;
      health: string;
      family: string;
    };
    paksha: Record<string, string>;
    tithiNames: Record<string, string>;
    moonPhaseNames: Record<string, string>;
    directionNames: Record<string, string>;
    gemNames: Record<string, string>;
  };
}) {
  const categoryItems: HoroscopeCategoryItem[] = data
    ? [
        {
          key: "love",
          title: labels.categoryTitles.love,
          text: data.love,
          rating: data.ratings.love,
        },
        {
          key: "career",
          title: labels.categoryTitles.career,
          text: data.career,
          rating: data.ratings.career,
        },
        {
          key: "money",
          title: labels.categoryTitles.money,
          text: data.money,
          rating: data.ratings.money,
        },
        {
          key: "health",
          title: labels.categoryTitles.health,
          text: data.health,
          rating: data.ratings.health,
        },
        {
          key: "family",
          title: labels.categoryTitles.family,
          text: data.family,
          rating: data.ratings.family,
        },
      ]
    : [];

  return (
    <section className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <div className="min-w-0 space-y-6">
        {!data ? (
          <div
            role="status"
            className="rounded-3xl border border-border bg-card p-6 shadow-card"
          >
            <p className="text-body text-muted-foreground">
              {labels.unavailable}
            </p>
            <RetryHoroscope label={labels.retry} />
          </div>
        ) : (
          <>
            <HoroscopeOverview
              dateLabel={dateLabel}
              summaryTitle={labels.summary}
              summary={data.summary}
              highlightsTitle={labels.overviewHighlights}
              advice={data.advice}
              cautionTitle={labels.caution}
              caution={data.caution}
            />
            {/* <h6>hello all bainchod):</h6> */}

            <PeriodSpecificReading
              period={period}
              content={periodContent(data, period)}
              locale={locale}
              labels={{
                moodRating: labels.moodRating,
                bestDates: labels.bestDates,
                carefulDates: labels.carefulDates,
                keyMonths: labels.keyMonths,
                monthRating: labels.monthRating,
              }}
            />

            <HoroscopeCategorySection
              locale={locale}
              items={categoryItems}
              ratingLabel={labels.ratingsTitle}
            />
          </>
        )}
      </div>

      <aside className="min-w-0 space-y-6 lg:sticky lg:top-20">
        {data ? (
          <LuckyElements
            locale={locale}
            luckyNumber={data.luckyNumber}
            luckyColor={data.luckyColor}
            luckyColorHex={data.luckyColorHex}
            luckyDirection={data.luckyDirection}
            gemstone={data.sign.gem}
            luckyDays={data.content.lucky.days}
            labels={{
              title: labels.luckyTitle,
              luckyNumber: labels.luckyNumber,
              luckyColor: labels.luckyColor,
              luckyDirection: labels.luckyDirection,
              gemstone: labels.gemstone,
              luckyDays: labels.luckyDays,
              directionNames: labels.directionNames,
              gemNames: labels.gemNames,
            }}
          />
        ) : null}

        <DailyHighlights
          locale={locale}
          ratings={data?.ratings ?? null}
          sky={sky}
          labels={{
            highlightsTitle: labels.highlightsTitle,
            skySnapshotTitle: labels.skySnapshotTitle,
            tithi: labels.tithi,
            moon: labels.moon,
            phase: labels.phase,
            categories:
              period === "daily"
                ? { ...labels.categories, love: labels.relationship }
                : labels.categories,
            paksha: labels.paksha,
            tithiNames: labels.tithiNames,
            moonPhaseNames: labels.moonPhaseNames,
          }}
        />
      </aside>
    </section>
  );
}
