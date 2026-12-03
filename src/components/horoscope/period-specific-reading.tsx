import type { HoroscopeContent } from "@/src/lib/ai/schemas";
import {
  formatDate,
  formatNumber,
  type AppLocale,
} from "@/src/lib/i18n-format";

export function PeriodSpecificReading({
  period,
  content,
  locale,
  labels,
}: {
  period: "daily" | "weekly" | "monthly" | "yearly";
  content:
    | HoroscopeContent["weekly"]
    | HoroscopeContent["monthly"]
    | HoroscopeContent["yearly"]
    | undefined;
  locale: AppLocale;
  labels: {
    moodRating: string;
    bestDates: string;
    carefulDates: string;
    keyMonths: string;
    monthRating: string;
  };
}) {
  if (period === "weekly" && content && "days" in content) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
        <h2 className="text-h2 font-semibold">{labels.moodRating}</h2>
        <ol className="mt-5 space-y-3">
          {content.days.map((day) => (
            <li
              key={day.date}
              className="grid grid-cols-[minmax(7rem,auto)_1fr_auto] items-center gap-3 rounded-xl bg-secondary/50 p-3 sm:p-4"
            >
              <time dateTime={day.date} className="text-small font-semibold">
                {formatDate(new Date(`${day.date}T06:00:00.000Z`), locale, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </time>
              <span className="text-small text-muted-foreground">
                {day.line}
              </span>
              <span
                className="flex gap-1"
                role="img"
                aria-label={`${labels.moodRating}: ${formatNumber(day.mood, locale)} / 5`}
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={
                      index < day.mood
                        ? "size-2 rounded-full bg-accent"
                        : "size-2 rounded-full bg-muted"
                    }
                  />
                ))}
              </span>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (period === "monthly" && content && "weeks" in content) {
    return (
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 md:p-7">
        <div className="grid gap-3 sm:grid-cols-2">
          {content.weeks.map((week) => (
            <article
              key={week.title}
              className="rounded-xl bg-secondary/50 p-4"
            >
              <h3 className="font-semibold">{week.title}</h3>
              <p className="mt-2 text-small leading-6 text-muted-foreground">
                {week.text}
              </p>
            </article>
          ))}
        </div>
        <DateChips
          title={labels.bestDates}
          dates={content.bestDates}
          locale={locale}
        />
        <DateChips
          title={labels.carefulDates}
          dates={content.carefulDates}
          locale={locale}
        />
      </section>
    );
  }

  if (period === "yearly" && content && "quarters" in content) {
    const monthNames = Array.from({ length: 12 }, (_, index) =>
      new Intl.DateTimeFormat(
        locale === "bn" ? "bn-BD" : locale === "hi" ? "hi-IN" : "en-US",
        {
          month: "short",
          timeZone: "UTC",
        },
      ).format(new Date(Date.UTC(2026, index, 1))),
    );
    return (
      <section className="space-y-6 rounded-2xl border border-border bg-card p-5 md:p-7">
        <div className="grid gap-3 sm:grid-cols-2">
          {content.quarters.map((quarter) => (
            <article
              key={quarter.title}
              className="rounded-xl bg-secondary/50 p-4"
            >
              <h3 className="font-semibold">{quarter.title}</h3>
              <p className="mt-2 text-small leading-6 text-muted-foreground">
                {quarter.text}
              </p>
            </article>
          ))}
        </div>
        <div>
          <h3 className="font-semibold">{labels.keyMonths}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {content.keyMonths.map((item) => (
              <li
                key={item.month}
                className="rounded-full bg-secondary px-3 py-2 text-small"
              >
                <span className="font-semibold">
                  {monthNames[item.month - 1]}
                </span>
                <span className="text-muted-foreground"> · {item.note}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">{labels.monthRating}</h3>
          <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-12">
            {content.monthRatings.map((rating, index) => (
              <div key={monthNames[index]} className="min-w-0 text-center">
                <span className="block truncate text-[0.65rem] text-muted-foreground">
                  {monthNames[index]}
                </span>
                <span className="mt-2 flex h-24 items-end rounded-md bg-secondary/70 p-1">
                  <span
                    className="w-full rounded-sm bg-primary"
                    style={{ height: `${rating * 20}%` }}
                    role="img"
                    aria-label={`${monthNames[index]}: ${formatNumber(rating, locale)} / 5`}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return null;
}

function DateChips({
  title,
  dates,
  locale,
}: {
  title: string;
  dates: string[];
  locale: AppLocale;
}) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {dates.map((date) => (
          <li
            key={date}
            className="rounded-full border border-border px-3 py-1.5 text-small"
          >
            {formatDate(new Date(`${date}T06:00:00.000Z`), locale, {
              day: "numeric",
              month: "short",
            })}
          </li>
        ))}
      </ul>
    </div>
  );
}
