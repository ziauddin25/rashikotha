"use client";

import { z } from "zod";
import { useEffect, useState } from "react";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { localizeZodiacSign, type AppLocale } from "@/src/lib/i18n-format";
import { getApi, requestApi } from "@/src/lib/api/client";

const chartSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  createdAt: z.string(),
  sign: z.string().nullable(),
});
const chartsSchema = z.object({ charts: z.array(chartSchema) });
const deletedSchema = z.object({ deleted: z.literal(true) });

type SavedChart = z.output<typeof chartSchema>;

export function SavedCharts({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    title: string;
    loading: string;
    empty: string;
    unavailable: string;
    unnamed: string;
    signUnknown: string;
    remove: string;
    confirmRemove: string;
    cancel: string;
  };
}) {
  const [charts, setCharts] = useState<SavedChart[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/account/charts", chartsSchema, locale, controller.signal)
      .then(({ charts: savedCharts }) => setCharts(savedCharts))
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
          setError(labels.unavailable);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [labels.unavailable, locale]);

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await requestApi(
        `/api/v1/account/charts/${encodeURIComponent(id)}`,
        deletedSchema,
        locale,
        { method: "DELETE" },
      );
      setCharts((current) => current.filter((chart) => chart.id !== id));
      setLoadFailed(false);
      setConfirmingId(null);
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-7 border-t border-border pt-6">
      <h3 className="text-h3 font-semibold">{labels.title}</h3>
      <ApiFeedback error={error} />
      {loading ? (
        <p role="status" className="mt-4 text-small text-muted-foreground">
          {labels.loading}
        </p>
      ) : loadFailed ? null : charts.length ? (
        <ul className="mt-4 space-y-3">
          {charts.map((chart) => (
            <li
              key={chart.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
            >
              <div>
                <p className="font-semibold">{chart.name ?? labels.unnamed}</p>
                <p className="mt-1 text-small text-muted-foreground">
                  {chart.sign
                    ? localizeZodiacSign(chart.sign, locale)
                    : labels.signUnknown}{" "}
                  · {new Date(chart.createdAt).toLocaleDateString(locale)}
                </p>
              </div>
              {confirmingId === chart.id ? (
                <div className="flex items-center gap-2">
                  <p className="text-small text-muted-foreground">
                    {labels.confirmRemove}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleDelete(chart.id)}
                    disabled={busyId !== null}
                    className="min-h-10 rounded-lg bg-destructive px-3 text-small font-semibold text-white disabled:opacity-50"
                  >
                    {labels.remove}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    disabled={busyId !== null}
                    className="min-h-10 rounded-lg border border-border px-3 text-small font-semibold disabled:opacity-50"
                  >
                    {labels.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingId(chart.id)}
                  disabled={busyId !== null}
                  className="min-h-10 rounded-lg border border-border px-3 text-small font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
                >
                  {labels.remove}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-small text-muted-foreground">{labels.empty}</p>
      )}
    </section>
  );
}
