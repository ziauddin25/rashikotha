"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
import { zodiacSigns } from "@/src/constants/signs";
import {
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
} from "./primitives";

const listSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      sign: z.string(),
      symbol: z.string(),
      period: z.string(),
      locale: z.string(),
      startDate: z.string(),
      status: z.string(),
      heldAt: z.string().nullable(),
      model: z.string().nullable(),
      summary: z.string(),
      updatedAt: z.string(),
    }),
  ),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

type ListData = z.output<typeof listSchema>;

const periods = ["daily", "weekly", "monthly", "yearly"] as const;
const locales = ["bn", "en", "hi"] as const;
const statuses = ["draft", "published", "archived"] as const;

export function HoroscopeList() {
  const [filters, setFilters] = useState({
    sign: "",
    locale: "",
    period: "",
    status: "",
    date: "",
    q: "",
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
      params.set("pageSize", "20");
      const result = await getApi(
        `/api/admin/horoscopes?${params.toString()}`,
        listSchema,
        "en",
      );
      setData(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load horoscopes.",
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

  return (
    <div>
      <PageHeader
        title="Horoscope Management"
        description="Browse, filter, and edit generated horoscope records."
      />

      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Field label="Sign">
          <select
            className={inputClass}
            value={filters.sign}
            onChange={(event) => updateFilter("sign", event.target.value)}
          >
            <option value="">All signs</option>
            {zodiacSigns.map((sign) => (
              <option key={sign.slug} value={sign.slug}>
                {sign.symbol} {sign.en}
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
            <option value="">All locales</option>
            {locales.map((locale) => (
              <option key={locale} value={locale}>
                {locale}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Period">
          <select
            className={inputClass}
            value={filters.period}
            onChange={(event) => updateFilter("period", event.target.value)}
          >
            <option value="">All periods</option>
            {periods.map((period) => (
              <option key={period} value={period}>
                {period}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            className={inputClass}
            value={filters.status}
            onChange={(event) => updateFilter("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input
            type="date"
            className={inputClass}
            value={filters.date}
            onChange={(event) => updateFilter("date", event.target.value)}
          />
        </Field>
        <Field label="Search summary">
          <input
            type="search"
            className={inputClass}
            placeholder="Keyword…"
            value={filters.q}
            onChange={(event) => updateFilter("q", event.target.value)}
          />
        </Field>
      </div>

      {loading && !data ? (
        <LoadingState label="Loading horoscopes…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState message="No horoscope records match the current filters." />
      ) : (
        <>
          <DataTable
            head={[
              "Sign",
              "Period",
              "Locale",
              "Date",
              "Status",
              "Model",
              "Summary",
              "Updated",
            ]}
          >
            {data.items.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="px-4 py-3 font-medium text-foreground">
                  <Link
                    href={`/admin/horoscopes/${row.id}`}
                    className="hover:underline"
                  >
                    {row.symbol} {row.sign}
                  </Link>
                </td>
                <td className="px-4 py-3 capitalize">{row.period}</td>
                <td className="px-4 py-3 uppercase">{row.locale}</td>
                <td className="px-4 py-3">{row.startDate}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                  {row.heldAt ? (
                    <span className="ml-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                      held
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.model ?? "—"}
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-muted-foreground">
                  {row.summary}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {new Date(row.updatedAt).toLocaleString("en-US", {
                    timeZone: "Asia/Dhaka",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        </>
      )}
    </div>
  );
}
