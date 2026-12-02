"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { getApi, ApiClientError } from "@/src/lib/api/client";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import {
  formatNumber,
  formatWeekday,
  localizeZodiacSign,
  type AppLocale,
} from "@/src/lib/i18n-format";

const panjikaSchema = z.object({
  date: z.string(),
  bengaliDate: z.object({
    year: z.number(),
    month: z.string(),
    day: z.number(),
  }),
  weekday: z.string(),
  tithi: z.object({
    index: z.number(),
    name: z.string(),
    paksha: z.string(),
  }),
  nakshatra: z.object({
    index: z.number(),
    name: z.string(),
    pada: z.number(),
  }),
  sunrise: z.string().nullable(),
  sunset: z.string().nullable(),
  rahuKal: z.object({ start: z.string(), end: z.string() }).nullable(),
});

const moonSchema = z.object({
  date: z.string(),
  sign: z.string(),
  phase: z.string(),
  illumination: z.number().min(0).max(1),
});

function useSelectedDate(initialDate: string) {
  const [date, setDate] = useState(initialDate);
  return [date, setDate] as const;
}

function useDateRequest<S extends z.ZodType>(
  path: string,
  schema: S,
  locale: AppLocale,
  date: string,
  unavailable: string,
) {
  const [result, setResult] = useState<{
    date: string;
    data: z.output<S> | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    getApi(
      `${path}?date=${encodeURIComponent(date)}`,
      schema,
      locale,
      controller.signal,
    )
      .then((data) => setResult({ date, data, error: null }))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          date,
          data: null,
          error: cause instanceof ApiClientError ? cause.message : unavailable,
        });
      });

    return () => controller.abort();
  }, [date, locale, path, schema, unavailable]);

  const currentResult = result?.date === date ? result : null;
  return {
    data: currentResult?.data ?? null,
    loading: Boolean(date) && !currentResult,
    error: currentResult?.error ?? null,
  };
}

export function PanjikaViewer({
  locale,
  initialDate,
  labels,
}: {
  locale: AppLocale;
  initialDate: string;
  labels: {
    date: string;
    loading: string;
    tithi: string;
    nakshatra: string;
    weekday: string;
    sunrise: string;
    sunset: string;
    rahuKal: string;
    unavailable: string;
  };
}) {
  const [date, setDate] = useSelectedDate(initialDate);
  const { data, loading, error } = useDateRequest(
    "/api/v1/panjika",
    panjikaSchema,
    locale,
    date,
    labels.unavailable,
  );
  const display = data;

  return (
    <div>
      <label className="text-small font-semibold" htmlFor="panjika-date">
        {labels.date}
      </label>
      <input
        id="panjika-date"
        className="mt-2 block h-11 w-full max-w-xs rounded-xl border border-input bg-background px-3 text-body"
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <ApiFeedback
        loading={loading ? labels.loading : undefined}
        error={error}
      />
      {display ? (
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <SkyValue
            label={labels.weekday}
            value={formatWeekday(
              new Date(`${display.date}T06:00:00.000Z`),
              locale,
            )}
          />
          <SkyValue
            label={labels.tithi}
            value={`${display.tithi.name} · ${display.tithi.paksha}`}
          />
          <SkyValue
            label={labels.nakshatra}
            value={`${display.nakshatra.name} · ${display.nakshatra.pada}`}
          />
          <SkyValue
            label={labels.sunrise}
            value={display.sunrise ?? labels.unavailable}
          />
          <SkyValue
            label={labels.sunset}
            value={display.sunset ?? labels.unavailable}
          />
          <SkyValue
            label={labels.rahuKal}
            value={
              display.rahuKal
                ? `${display.rahuKal.start}–${display.rahuKal.end}`
                : labels.unavailable
            }
          />
          <SkyValue
            label={`${display.bengaliDate.month} ${display.bengaliDate.year}`}
            value={String(display.bengaliDate.day)}
          />
        </dl>
      ) : null}
    </div>
  );
}

export function MoonViewer({
  locale,
  initialDate,
  labels,
}: {
  locale: AppLocale;
  initialDate: string;
  labels: {
    date: string;
    loading: string;
    sign: string;
    phase: string;
    illumination: string;
    unavailable: string;
  };
}) {
  const [date, setDate] = useSelectedDate(initialDate);
  const { data, loading, error } = useDateRequest(
    "/api/v1/sky/moon",
    moonSchema,
    locale,
    date,
    labels.unavailable,
  );
  const display = data;

  return (
    <div>
      <label className="text-small font-semibold" htmlFor="moon-date">
        {labels.date}
      </label>
      <input
        id="moon-date"
        className="mt-2 block h-11 w-full max-w-xs rounded-xl border border-input bg-background px-3 text-body"
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <ApiFeedback
        loading={loading ? labels.loading : undefined}
        error={error}
      />
      {display ? (
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <SkyValue
            label={labels.sign}
            value={localizeZodiacSign(display.sign, locale)}
          />
          <SkyValue label={labels.phase} value={display.phase} />
          <SkyValue
            label={labels.illumination}
            value={`${formatNumber(
              Math.round(display.illumination * 100),
              locale,
            )}%`}
          />
        </dl>
      ) : null}
    </div>
  );
}

function SkyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-h3 font-semibold">{value}</dd>
    </div>
  );
}
