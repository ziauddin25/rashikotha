"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { ApiClientError, getApi } from "@/src/lib/api/client";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { formatNumber, type AppLocale } from "@/src/lib/i18n-format";

const luckySchema = z.array(
  z.object({
    sign: z.string(),
    number: z.number(),
    color: z.string(),
    day: z.string(),
  }),
);

export function LuckyHighlights({
  locale,
  labels,
  limit = 3,
}: {
  locale: AppLocale;
  labels: { loading: string; unavailable: string };
  limit?: number;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<z.output<typeof luckySchema>>([]);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/lucky", luckySchema, locale, controller.signal)
      .then(setItems)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof ApiClientError ? cause.message : labels.unavailable,
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [labels.unavailable, locale]);

  return (
    <div>
      <ApiFeedback
        loading={loading ? labels.loading : undefined}
        error={error}
      />
      {items.length ? (
        <ul className="mt-4 space-y-3">
          {items.slice(0, limit).map((item) => (
            <li
              key={item.sign}
              className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0"
            >
              <span className="min-w-0 truncate text-small font-medium">
                {item.sign}
              </span>
              <span className="flex shrink-0 items-center gap-2 text-small">
                <span>{formatNumber(item.number, locale)}</span>
                <span
                  className="max-w-24 truncate text-muted-foreground"
                  title={item.color}
                >
                  {item.color}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
