import { formatDate, type AppLocale } from "@/src/lib/i18n-format";
import { Check } from "lucide-react";
import { Link } from "@/src/i18n/navigation";
import type { HoroscopePageData } from "@/src/lib/horoscope/service";
import { PeriodSpecificReading } from "@/src/components/horoscope/period-specific-reading";
import { RetryHoroscope } from "@/src/components/horoscope/retry-horoscope";

const categoryKeys = ["love", "career", "money", "health", "family"] as const;
const dailyRatingKeys = ["money", "family", "love", "career"] as const;

function periodContent(
  data: HoroscopePageData,
  period: "daily" | "weekly" | "monthly" | "yearly",
) {
  if (period === "weekly") return data.content.weekly;
  if (period === "monthly") return data.content.monthly;
  if (period === "yearly") return data.content.yearly;
  return undefined;
}

function displayLuckyDays(values: string[], locale: AppLocale) {
  return values
    .map((value) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return formatDate(new Date(`${value}T06:00:00.000Z`), locale, {
          day: "numeric",
          month: "short",
        });
      }
      if (/^\d{1,2}$/.test(value)) {
        const month = Number(value);
        if (month >= 1 && month <= 12) {
          const monthName = new Intl.DateTimeFormat(
            locale === "bn" ? "bn-BD" : locale === "hi" ? "hi-IN" : "en-US",
            { month: "short", timeZone: "UTC" },
          ).format(new Date(Date.UTC(2026, month - 1, 1)));
          return monthName;
        }
      }
      return value;
    })
    .join(", ");
}

export function DailyHoroscope({
  locale,
  period = "daily",
  labels,
  moreLinks,
  data,
}: {
  locale: AppLocale;
  period?: "daily" | "weekly" | "monthly" | "yearly";
  labels: {
    loading: string;
    unavailable: string;
    retry: string;
    summary: string;
    ratingsTitle?: string;
    relationship?: string;
    luckyNumber: string;
    luckyColor: string;
    luckyTitle?: string;
    luckyDirection?: string;
    luckyDays?: string;
    advice?: string;
    caution?: string;
    moreTitle?: string;
    moodRating: string;
    bestDates: string;
    carefulDates: string;
    keyMonths: string;
    monthRating: string;
    ruler?: string;
    gemstone?: string;
    categories: Record<(typeof categoryKeys)[number], string>;
    ratings: string;
  };
  moreLinks?: { href: string; label: string }[];
  data: HoroscopePageData | null;
}) {
  const horoscope = data;
  const ratingKeys = period === "daily" ? dailyRatingKeys : categoryKeys;

  return (
    <section className="mt-8">
      {!horoscope ? (
        <div
          role="status"
          className="mt-5 rounded-2xl border border-border bg-card p-5"
        >
          <p className="text-small text-muted-foreground">
            {labels.unavailable}
          </p>
          <RetryHoroscope label={labels.retry} />
        </div>
      ) : null}
      {horoscope ? (
        <div className="mt-5 space-y-5">
          <div className="rounded-3xl border border-primary/15 bg-primary/5 p-5 md:p-8">
            <p className="text-small font-semibold text-primary">
              {horoscope.startDate}
            </p>
            <h2 className="mt-2 text-h2 font-semibold">{labels.summary}</h2>
            <p className="mt-3 max-w-[68ch] whitespace-pre-line text-body-lg leading-8">
              {horoscope.reading}
            </p>
          </div>
          <PeriodSpecificReading
            period={period}
            content={periodContent(horoscope, period)}
            locale={locale}
            labels={{
              moodRating: labels.moodRating,
              bestDates: labels.bestDates,
              carefulDates: labels.carefulDates,
              keyMonths: labels.keyMonths,
              monthRating: labels.monthRating,
            }}
          />
          <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
            <h2 className="text-h2 font-semibold">
              {labels.ratingsTitle ?? labels.ratings}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {ratingKeys.map((key) => (
                <article
                  key={key}
                  className="rounded-xl bg-secondary/60 p-4 text-center"
                >
                  <h3 className="text-small font-semibold">
                    {key === "love" && period === "daily"
                      ? (labels.relationship ?? labels.categories[key])
                      : labels.categories[key]}
                  </h3>
                  <p
                    className="mt-2 text-lg tracking-[0.12em] text-primary"
                    aria-label={`${labels.categories[key]}: ${horoscope.ratings[key]} / 5`}
                  >
                    {"★".repeat(horoscope.ratings[key])}
                    <span className="text-muted-foreground/40">
                      {"★".repeat(5 - horoscope.ratings[key])}
                    </span>
                  </p>
                </article>
              ))}
            </div>
          </section>
          {moreLinks?.length ? (
            <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
              <h2 className="text-h2 font-semibold">{labels.moreTitle}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {moreLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    locale={locale}
                    className="inline-flex min-h-10 items-center rounded-full border border-border bg-background px-4 text-small font-semibold transition hover:border-primary/30 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section className="rounded-2xl border border-primary/15 bg-primary/5 p-5 md:p-7">
            <h2 className="text-h2 font-semibold">
              {labels.luckyTitle ?? labels.luckyNumber}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[
                {
                  label: labels.luckyNumber,
                  value: String(horoscope.luckyNumber),
                },
                { label: labels.luckyColor, value: horoscope.luckyColor },
                ...(labels.luckyDirection && horoscope.luckyDirection
                  ? [
                      {
                        label: labels.luckyDirection,
                        value: horoscope.luckyDirection,
                      },
                    ]
                  : []),
                ...(labels.gemstone
                  ? [{ label: labels.gemstone, value: horoscope.sign.gem }]
                  : []),
                ...(labels.luckyDays && horoscope.content.lucky.days.length
                  ? [
                      {
                        label: labels.luckyDays,
                        value: displayLuckyDays(
                          horoscope.content.lucky.days,
                          locale,
                        ),
                      },
                    ]
                  : []),
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-card p-4">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="mt-1 flex items-center gap-2 font-semibold">
                    {item.label === labels.luckyColor ? (
                      <span
                        aria-hidden="true"
                        className="size-3 rounded-full bg-accent ring-2 ring-accent/20"
                        style={{
                          backgroundColor:
                            item.label === labels.luckyColor
                              ? horoscope.luckyColorHex
                              : undefined,
                        }}
                      />
                    ) : null}
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>
          {labels.advice && horoscope.advice?.length ? (
            <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
              <h2 className="text-h2 font-semibold">{labels.advice}</h2>
              <ul className="mt-4 space-y-3">
                {horoscope.advice.map((item, index) => (
                  <li
                    key={`${index}-${item}`}
                    className="flex gap-3 text-small text-muted-foreground"
                  >
                    <Check
                      className="mt-0.5 size-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {labels.caution && horoscope.caution ? (
            <aside className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 md:p-6">
              <h2 className="text-h3 font-semibold">{labels.caution}</h2>
              <p className="mt-2 text-small text-muted-foreground">
                {horoscope.caution}
              </p>
            </aside>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
