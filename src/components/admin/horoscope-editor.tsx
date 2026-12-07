"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi, postApi, requestApi } from "@/src/lib/api/client";
import { ApiClientError } from "@/src/lib/api/client";
import { Button } from "@/src/components/ui/button";
import {
  AdminCard,
  EmptyState,
  ErrorState,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "./primitives";

const detailSchema = z.object({
  id: z.string(),
  sign: z.string(),
  symbol: z.string(),
  element: z.string(),
  ruler: z.string(),
  gem: z.string(),
  signNames: z.record(z.string(), z.string()),
  period: z.string(),
  locale: z.string(),
  startDate: z.string(),
  status: z.string(),
  heldAt: z.string().nullable(),
  model: z.string().nullable(),
  summary: z.string(),
  love: z.string(),
  career: z.string(),
  money: z.string(),
  health: z.string(),
  family: z.string(),
  luckyNumber: z.number(),
  luckyColor: z.string(),
  luckyColorHex: z.string(),
  luckyDirection: z.string(),
  advice: z.array(z.string()),
  caution: z.string(),
  ratings: z.unknown(),
  content: z.unknown(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

type Detail = z.output<typeof detailSchema>;

const updateResponseSchema = z.object({
  id: z.string(),
  updatedAt: z.string(),
});
const statusResponseSchema = z.object({
  id: z.string(),
  status: z.string(),
  unchanged: z.boolean(),
});
const activitySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      status: z.string(),
      metadata: z.unknown().nullable(),
      createdAt: z.string(),
    }),
  ),
});

const directions = [
  "North",
  "South",
  "East",
  "West",
  "Northeast",
  "Northwest",
  "Southeast",
  "Southwest",
] as const;

function publicPreviewUrl(record: Detail): string {
  const localePrefix =
    record.locale === "en" ? "/en" : record.locale === "hi" ? "/hi" : "";
  if (record.period === "daily") {
    return `${localePrefix}/daily/${record.sign}/${record.startDate}`;
  }
  if (record.period === "weekly") {
    return `${localePrefix}/weekly/${record.sign}/${record.startDate}`;
  }
  if (record.period === "monthly") {
    return `${localePrefix}/monthly/${record.sign}/${record.startDate.slice(0, 7)}`;
  }
  return `${localePrefix}/yearly/${record.sign}/${record.startDate.slice(0, 4)}`;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function HoroscopeEditor({ id }: { id: string }) {
  const [record, setRecord] = useState<Detail | null>(null);
  const [activity, setActivity] = useState<z.output<typeof activitySchema>["items"]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    summary: "",
    love: "",
    career: "",
    money: "",
    health: "",
    family: "",
    luckyNumber: 1,
    luckyColor: "",
    luckyColorHex: "#b08d57",
    luckyDirection: "North",
    advice: ["", "", ""],
    caution: "",
    contentJson: "{}",
  });

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [detail, log] = await Promise.all([
        getApi(`/api/admin/horoscopes/${id}`, detailSchema, "en"),
        getApi(
          `/api/admin/activity?entityType=horoscope&entityId=${encodeURIComponent(id)}&pageSize=10`,
          activitySchema,
          "en",
        ).catch(() => null),
      ]);
      setRecord(detail);
      setActivity(log?.items ?? []);
      setForm({
        summary: detail.summary,
        love: detail.love,
        career: detail.career,
        money: detail.money,
        health: detail.health,
        family: detail.family,
        luckyNumber: detail.luckyNumber,
        luckyColor: detail.luckyColor,
        luckyColorHex: detail.luckyColorHex,
        luckyDirection: detail.luckyDirection,
        advice:
          detail.advice.length === 3
            ? detail.advice
            : [detail.advice[0] ?? "", detail.advice[1] ?? "", detail.advice[2] ?? ""],
        caution: detail.caution,
        contentJson: JSON.stringify(detail.content ?? {}, null, 2),
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load record.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setSaving(true);
    setNotice(null);
    setError(null);
    let content: unknown;
    try {
      content = JSON.parse(form.contentJson);
    } catch {
      setSaving(false);
      setError("Period content is not valid JSON.");
      return;
    }
    try {
      await requestApi(
        `/api/admin/horoscopes/${id}`,
        updateResponseSchema,
        "en",
        {
          method: "PATCH",
          body: JSON.stringify({
            summary: form.summary,
            love: form.love,
            career: form.career,
            money: form.money,
            health: form.health,
            family: form.family,
            luckyNumber: Number(form.luckyNumber),
            luckyColor: form.luckyColor,
            luckyColorHex: form.luckyColorHex,
            luckyDirection: form.luckyDirection,
            advice: form.advice,
            caution: form.caution,
            content,
          }),
        },
      );
      setNotice("Horoscope saved.");
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to save changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(action: "publish" | "unpublish") {
    const verb = action === "publish" ? "publish" : "unpublish";
    if (
      !window.confirm(
        `${verb === "publish" ? "Publish" : "Unpublish"} this ${record?.period} ${record?.locale} horoscope?`,
      )
    ) {
      return;
    }
    setStatusBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await postApi(
        `/api/admin/horoscopes/${id}/status`,
        statusResponseSchema,
        "en",
        { action },
      );
      setNotice(
        result.unchanged
          ? `Already ${result.status}.`
          : `Horoscope ${result.status}.`,
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to update status.",
      );
    } finally {
      setStatusBusy(false);
    }
  }

  if (loading && !record) return <LoadingState label="Loading horoscope…" />;
  if (error && !record)
    return <ErrorState message={error} onRetry={() => void load()} />;
  if (!record) return <EmptyState message="Horoscope not found." />;

  const textAreas: {
    key: "summary" | "love" | "career" | "money" | "health" | "family" | "caution";
    label: string;
    rows: number;
  }[] = [
    { key: "summary", label: "Summary", rows: 4 },
    { key: "love", label: "Love", rows: 3 },
    { key: "career", label: "Career", rows: 3 },
    { key: "money", label: "Money", rows: 3 },
    { key: "health", label: "Health", rows: 3 },
    { key: "family", label: "Family", rows: 3 },
    { key: "caution", label: "Caution", rows: 3 },
  ];

  return (
    <div>
      <PageHeader
        title={`${record.symbol} ${record.sign} — ${record.period} (${record.locale})`}
        description={`${record.startDate} · ${record.signNames[record.locale] ?? record.sign}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={record.status} />
            <a
              href={publicPreviewUrl(record)}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Preview public page
            </a>
            <Link
              href="/admin/horoscopes"
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Back to list
            </Link>
          </div>
        }
      />

      {notice ? (
        <p className="mb-4 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <AdminCard className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-foreground">
            Content editor
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Model: {record.model ?? "manual"} · Created{" "}
            {formatDateTime(record.createdAt)} · Updated{" "}
            {formatDateTime(record.updatedAt)}
          </p>
          <div className="mt-4 grid gap-4">
            {textAreas.map((field) => (
              <Field key={field.key} label={field.label}>
                <textarea
                  rows={field.rows}
                  value={form[field.key]}
                  onChange={(event) =>
                    setField(field.key, event.target.value)
                  }
                  className={inputClass}
                />
              </Field>
            ))}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Lucky number (1–99)">
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={form.luckyNumber}
                  onChange={(event) =>
                    setField("luckyNumber", Number(event.target.value))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Lucky color">
                <input
                  type="text"
                  value={form.luckyColor}
                  onChange={(event) => setField("luckyColor", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Lucky color hex">
                <input
                  type="text"
                  value={form.luckyColorHex}
                  onChange={(event) =>
                    setField("luckyColorHex", event.target.value)
                  }
                  className={inputClass}
                  placeholder="#b08d57"
                />
              </Field>
              <Field label="Lucky direction">
                <select
                  value={form.luckyDirection}
                  onChange={(event) =>
                    setField("luckyDirection", event.target.value)
                  }
                  className={inputClass}
                >
                  {directions.map((direction) => (
                    <option key={direction} value={direction}>
                      {direction}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4">
              {form.advice.map((advice, index) => (
                <Field key={index} label={`Advice ${index + 1}`}>
                  <textarea
                    rows={2}
                    value={advice}
                    onChange={(event) =>
                      setField("advice", [
                        ...form.advice.slice(0, index),
                        event.target.value,
                        ...form.advice.slice(index + 1),
                      ])
                    }
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={() => void save()} disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
              {record.status === "published" ? (
                <Button
                  variant="outline"
                  disabled={statusBusy}
                  onClick={() => void changeStatus("unpublish")}
                >
                  Unpublish
                </Button>
              ) : (
                <Button
                  variant="gold"
                  disabled={statusBusy}
                  onClick={() => void changeStatus("publish")}
                >
                  Publish
                </Button>
              )}
            </div>
          </div>
        </AdminCard>

        <div className="flex flex-col gap-4">
          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Record metadata
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Sign", `${record.symbol} ${record.sign}`],
                ["Element", record.element],
                ["Ruler", record.ruler],
                ["Gem", record.gem],
                ["Period", record.period],
                ["Locale", record.locale],
                ["Start date", record.startDate],
                ["Status", record.status],
                [
                  "Hold",
                  record.heldAt ? `held since ${formatDateTime(record.heldAt)}` : "—",
                ],
                ["Model", record.model ?? "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium text-foreground capitalize">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </AdminCard>

          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Period content (weekly / monthly / yearly)
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Structured JSON stored with this record. Edit carefully — it is
              validated server-side before saving.
            </p>
            <div className="mt-3">
              <Field label="Content JSON">
                <textarea
                  rows={14}
                  value={form.contentJson}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      contentJson: event.target.value,
                    }))
                  }
                  className={`${inputClass} font-mono text-xs`}
                  spellCheck={false}
                />
              </Field>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium text-primary">
                View ratings JSON
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-muted p-3 text-xs text-foreground">
                {JSON.stringify(record.ratings, null, 2)}
              </pre>
            </details>
          </AdminCard>

          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Audit history
            </h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No admin actions recorded for this record.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {activity.map((row) => (
                  <li key={row.id} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {row.action}
                      </span>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(row.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
