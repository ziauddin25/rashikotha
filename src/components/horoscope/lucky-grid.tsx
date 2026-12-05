"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock, Gem, Hash, Palette } from "lucide-react";
import { z } from "zod";
import { ApiClientError, getApi } from "@/src/lib/api/client";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { Link } from "@/src/i18n/navigation";
import { formatNumber, type AppLocale } from "@/src/lib/i18n-format";

const luckyItemSchema = z.object({
  slug: z.string(),
  sign: z.string(),
  symbol: z.string(),
  dateRange: z.string(),
  number: z.number(),
  color: z.string(),
  colorHex: z.string(),
  gem: z.string(),
  timeSlot: z.number(),
});

const luckySchema = z.array(luckyItemSchema);

export function LuckyGrid({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    loading: string;
    unavailable: string;
    number: string;
    color: string;
    time: string;
    gem: string;
    viewDaily: string;
    timeSlots: string[];
    gemNames: Record<string, string>;
  };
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
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const safeHex = /^#[0-9a-fA-F]{6}$/.test(item.colorHex)
              ? item.colorHex
              : "#b08d57";
            const timeLabel =
              labels.timeSlots[item.timeSlot] ??
              labels.timeSlots[0] ??
              "";
            const gemLabel = labels.gemNames[item.gem] ?? item.gem;
            return (
              <li key={item.slug}>
                <Link
                  href={`/daily/${item.slug}`}
                  locale={locale}
                  className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-card transition hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-xl"
                      aria-hidden="true"
                    >
                      {item.symbol}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-h3 font-semibold text-foreground">
                        {item.sign}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.dateRange}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-small">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2 text-muted-foreground">
                        <Hash className="size-4 text-primary" aria-hidden="true" />
                        {labels.number}
                      </dt>
                      <dd className="font-semibold text-foreground">
                        {formatNumber(item.number, locale)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2 text-muted-foreground">
                        <Palette className="size-4 text-primary" aria-hidden="true" />
                        {labels.color}
                      </dt>
                      <dd className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-4 shrink-0 rounded-full border border-black/15 dark:border-white/25"
                          style={{ backgroundColor: safeHex }}
                        />
                        <span className="truncate font-semibold text-foreground">
                          {item.color}
                        </span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="size-4 text-primary" aria-hidden="true" />
                        {labels.time}
                      </dt>
                      <dd className="font-semibold text-foreground">
                        {timeLabel}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2 text-muted-foreground">
                        <Gem className="size-4 text-primary" aria-hidden="true" />
                        {labels.gem}
                      </dt>
                      <dd className="font-semibold text-foreground">
                        {gemLabel}
                      </dd>
                    </div>
                  </dl>

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-small font-semibold text-primary">
                    {labels.viewDaily}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
