"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi, postApi } from "@/src/lib/api/client";
import { ApiClientError } from "@/src/lib/api/client";
import { Button } from "@/src/components/ui/button";
import {
  AdminCard,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
  Pagination,
  StatCard,
  StatusBadge,
} from "./primitives";

const configSchema = z.object({
  writerModel: z.string().nullable(),
  chatModel: z.string().nullable(),
  environment: z.object({
    geminiApiKey: z.boolean(),
    anthropicApiKey: z.boolean(),
    redis: z.boolean(),
    cronSecret: z.boolean(),
  }),
});

const logsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      kind: z.string(),
      locale: z.string(),
      model: z.string(),
      tokens: z.number(),
      retries: z.number(),
      status: z.string(),
      details: z.unknown().nullable(),
      createdAt: z.string(),
    }),
  ),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

const runResponseSchema = z.object({
  period: z.string(),
  startDate: z.string(),
  generated: z.number(),
  skipped: z.number(),
  failed: z.number(),
});

type Config = z.output<typeof configSchema>;
type Logs = z.output<typeof logsSchema>;

const periods = ["daily", "weekly", "monthly", "yearly"] as const;
const statuses = ["passed", "rejected", "failed"] as const;
const kinds = ["writer", "translator"] as const;
const locales = ["bn", "en", "hi"] as const;

function dhakaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function GenerationPanel() {
  const [config, setConfig] = useState<Config | null>(null);
  const [logs, setLogs] = useState<Logs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [filters, setFilters] = useState({
    status: "",
    kind: "",
    locale: "",
    model: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);

  const [runPeriod, setRunPeriod] = useState<(typeof periods)[number]>("daily");
  const [runDate, setRunDate] = useState(dhakaToday());
  const [runForce, setRunForce] = useState(false);
  const [running, setRunning] = useState(false);
  const [runNotice, setRunNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) {
        if (value) params.set(key, value);
      }
      params.set("page", String(page));
      params.set("pageSize", "25");
      const [configResult, logsResult] = await Promise.all([
        getApi("/api/admin/generation/config", configSchema, "en"),
        getApi(`/api/admin/generation/logs?${params.toString()}`, logsSchema, "en"),
      ]);
      setConfig(configResult);
      setLogs(logsResult);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load generation data.",
      );
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  function updateFilter(key: keyof typeof filters, value: string) {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function runGeneration() {
    if (
      runForce &&
      !window.confirm(
        `Force regeneration for ${runPeriod} starting ${runDate}? This rewrites all published rows for that period/date.`,
      )
    ) {
      return;
    }
    setRunning(true);
    setRunNotice(null);
    setError(null);
    try {
      const result = await postApi(
        "/api/admin/generation/run",
        runResponseSchema,
        "en",
        {
          period: runPeriod,
          startDate: runDate || undefined,
          force: runForce,
        },
      );
      setRunNotice(
        `Done: ${result.generated} generated, ${result.skipped} skipped, ${result.failed} failed for ${result.period} ${result.startDate}.`,
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Generation failed. Check the logs below.",
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="AI Generation"
        description="Monitor Gemini generation logs and trigger safe regeneration runs."
      />

      {config ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Writer model"
            value={config.writerModel ?? "not configured"}
            hint="AI_MODEL_WRITER"
          />
          <StatCard
            label="Chat model"
            value={config.chatModel ?? "default"}
            hint="AI_MODEL_CHAT"
          />
          <StatCard
            label="Gemini API key"
            value={config.environment.geminiApiKey ? "Configured" : "Missing"}
          />
          <StatCard
            label="Infrastructure"
            value={`${[config.environment.redis && "Redis", config.environment.cronSecret && "Cron", config.environment.anthropicApiKey && "Anthropic"].filter(Boolean).join(", ") || "minimal"}`}
            hint="Presence flags only — values are never shown"
          />
        </div>
      ) : null}

      <AdminCard className="mb-6">
        <h2 className="text-sm font-semibold text-foreground">
          Run generation
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Uses the existing pipeline: Gemini pacing, retries, reviewer, and
          idempotent upserts. Missing sign/locale rows are filled; published rows
          are skipped unless Force is enabled.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Field label="Period">
            <select
              className={inputClass}
              value={runPeriod}
              onChange={(event) =>
                setRunPeriod(event.target.value as (typeof periods)[number])
              }
            >
              {periods.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Start date">
            <input
              type="date"
              className={inputClass}
              value={runDate}
              onChange={(event) => setRunDate(event.target.value)}
            />
          </Field>
          <Field label="Force regenerate">
            <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm">
              <input
                type="checkbox"
                checked={runForce}
                onChange={(event) => setRunForce(event.target.checked)}
              />
              Rewrite published rows
            </label>
          </Field>
          <div className="flex items-end">
            <Button
              onClick={() => void runGeneration()}
              disabled={running || !runDate}
              className="w-full"
            >
              {running ? "Generating… (may take minutes)" : "Run generation"}
            </Button>
          </div>
        </div>
        {runNotice ? (
          <p className="mt-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground">
            {runNotice}
          </p>
        ) : null}
      </AdminCard>

      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-3 lg:grid-cols-6">
        <Field label="Status">
          <select
            className={inputClass}
            value={filters.status}
            onChange={(event) => updateFilter("status", event.target.value)}
          >
            <option value="">All</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Kind">
          <select
            className={inputClass}
            value={filters.kind}
            onChange={(event) => updateFilter("kind", event.target.value)}
          >
            <option value="">All</option>
            {kinds.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Locale">
          <select
            className={inputClass}
            value={filters.locale}
            onChange={(event) => updateFilter("locale", event.target.value)}
          >
            <option value="">All</option>
            {locales.map((locale) => (
              <option key={locale} value={locale}>
                {locale}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Model contains">
          <input
            type="search"
            className={inputClass}
            value={filters.model}
            onChange={(event) => updateFilter("model", event.target.value)}
          />
        </Field>
        <Field label="From">
          <input
            type="date"
            className={inputClass}
            value={filters.from}
            onChange={(event) => updateFilter("from", event.target.value)}
          />
        </Field>
        <Field label="To">
          <input
            type="date"
            className={inputClass}
            value={filters.to}
            onChange={(event) => updateFilter("to", event.target.value)}
          />
        </Field>
      </div>

      {loading && !logs ? (
        <LoadingState label="Loading generation logs…" />
      ) : error && !logs ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !logs || logs.items.length === 0 ? (
        <EmptyState message="No generation logs match the current filters." />
      ) : (
        <>
          <DataTable
            head={[
              "Time",
              "Kind",
              "Locale",
              "Status",
              "Model",
              "Tokens",
              "Retries",
              "Context",
              "Details",
            ]}
          >
            {logs.items.map((row) => {
              const details =
                row.details && typeof row.details === "object"
                  ? (row.details as Record<string, unknown>)
                  : null;
              const context = details
                ? [details.period, details.startDate, details.sign]
                    .filter(Boolean)
                    .join(" · ")
                : "—";
              return (
                <tr key={row.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                    {formatDateTime(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 capitalize">{row.kind}</td>
                  <td className="px-4 py-3 uppercase">{row.locale}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {row.model}
                  </td>
                  <td className="px-4 py-3">{row.tokens}</td>
                  <td className="px-4 py-3">{row.retries}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {context}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded(expanded === row.id ? null : row.id)
                      }
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {expanded === row.id ? "Hide" : "View"}
                    </button>
                    {expanded === row.id ? (
                      <pre className="mt-2 max-w-md overflow-auto rounded-xl bg-muted p-3 text-xs text-foreground">
                        {JSON.stringify(row.details, null, 2)}
                      </pre>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </DataTable>
          <Pagination
            page={logs.page}
            pageSize={logs.pageSize}
            total={logs.total}
            onPage={setPage}
          />
        </>
      )}
    </div>
  );
}
