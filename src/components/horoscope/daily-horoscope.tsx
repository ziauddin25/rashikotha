"use client";

import { z } from "zod";
import { useEffect, useState } from "react";
import {
  formatDate,
  formatNumber,
  type AppLocale,
} from "@/src/lib/i18n-format";
import { getApi, ApiClientError } from "@/src/lib/api/client";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";

const horoscopeSchema = z.object({
  sign: z.object({
    slug: z.string(),
    symbol: z.string(),
    name: z.string(),
    dates: z.string(),
    element: z.string(),
  }),
  period: z.string(),
  startDate: z.string(),
  summary: z.string(),
  love: z.string(),
  career: z.string(),
  money: z.string(),
  health: z.string(),
  family: z.string(),
  luckyNumber: z.number(),
  luckyColor: z.string(),
  ratings: z.object({
    love: z.number(),
    career: z.number(),
    money: z.number(),
    health: z.number(),
    family: z.number(),
  }),
});

const categoryKeys = ["love", "career", "money", "health", "family"] as const;

export function DailyHoroscope({
  slug,
  locale,
  period = "daily",
  labels,
}: {
  slug: string;
  locale: AppLocale;
  period?: "daily" | "weekly" | "monthly" | "yearly";
  labels: {
    loading: string;
    unavailable: string;
    summary: string;
    luckyNumber: string;
    luckyColor: string;
    categories: Record<(typeof categoryKeys)[number], string>;
    ratings: string;
  };
}) {
  const requestKey = `${locale}:${period}:${slug}`;
  const [result, setResult] = useState<{
    key: string;
    horoscope: z.output<typeof horoscopeSchema> | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi(
      `/api/v1/horoscope/${period}/${slug}`,
      horoscopeSchema,
      locale,
      controller.signal,
    )
      .then((horoscope) =>
        setResult({ key: requestKey, horoscope, error: null }),
      )
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          horoscope: null,
          error:
            cause instanceof ApiClientError
              ? cause.message
              : labels.unavailable,
        });
      });

    return () => controller.abort();
  }, [labels.unavailable, locale, period, requestKey, slug]);

  const currentResult = result?.key === requestKey ? result : null;
  const horoscope = currentResult?.horoscope ?? null;

  return (
    <section className="mt-8">
      <ApiFeedback
        loading={!currentResult ? labels.loading : undefined}
        error={currentResult?.error}
      />
      {horoscope ? (
        <div className="mt-5 space-y-5">
          <div className="rounded-2xl border border-primary/15 bg-primary/5 p-5 md:p-7">
            <p className="text-small font-semibold text-primary">
              {formatDate(
                new Date(`${horoscope.startDate}T00:00:00.000Z`),
                locale,
              )}
            </p>
            <h2 className="mt-2 text-h2 font-semibold">{labels.summary}</h2>
            <p className="mt-3 max-w-[72ch] text-body-lg">
              {horoscope.summary}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-small">
              <span className="rounded-full bg-card px-4 py-2">
                {labels.luckyNumber}:{" "}
                {formatNumber(horoscope.luckyNumber, locale)}
              </span>
              <span className="rounded-full bg-card px-4 py-2">
                {labels.luckyColor}: {horoscope.luckyColor}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {categoryKeys.map((key) => (
              <article
                key={key}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-h3 font-semibold">
                    {labels.categories[key]}
                  </h3>
                  <span
                    className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold"
                    aria-label={`${labels.ratings}: ${horoscope.ratings[key]} / 5`}
                  >
                    {horoscope.ratings[key]}/5
                  </span>
                </div>
                <p className="mt-3 text-small text-muted-foreground">
                  {horoscope[key]}
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
