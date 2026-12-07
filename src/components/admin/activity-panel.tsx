"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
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

const activitySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      adminId: z.string(),
      action: z.string(),
      entityType: z.string().nullable(),
      entityId: z.string().nullable(),
      status: z.string(),
      metadata: z.unknown().nullable(),
      createdAt: z.string(),
    }),
  ),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

type Activity = z.output<typeof activitySchema>;

export function ActivityPanel() {
  const [filters, setFilters] = useState({
    action: "",
    entityType: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Activity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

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
      const result = await getApi(
        `/api/admin/activity?${params.toString()}`,
        activitySchema,
        "en",
      );
      setData(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load activity.",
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
        title="Activity Logs"
        description="Audit trail of administrative actions."
      />

      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Action contains">
          <input
            type="search"
            className={inputClass}
            placeholder="horoscope.update…"
            value={filters.action}
            onChange={(event) => updateFilter("action", event.target.value)}
          />
        </Field>
        <Field label="Entity type">
          <select
            className={inputClass}
            value={filters.entityType}
            onChange={(event) => updateFilter("entityType", event.target.value)}
          >
            <option value="">All</option>
            <option value="horoscope">horoscope</option>
            <option value="generation">generation</option>
          </select>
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

      {loading && !data ? (
        <LoadingState label="Loading activity…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState message="No admin activity recorded yet." />
      ) : (
        <>
          <DataTable
            head={["Time", "Action", "Entity", "Status", "Admin", "Metadata"]}
          >
            {data.items.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                  {new Date(row.createdAt).toLocaleString("en-US", {
                    timeZone: "Asia/Dhaka",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </td>
                <td className="px-4 py-3 font-medium text-foreground">
                  {row.action}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {row.entityType ?? "—"}
                  {row.entityId ? ` · ${row.entityId.slice(0, 12)}…` : ""}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {row.adminId.slice(0, 10)}…
                </td>
                <td className="px-4 py-3">
                  {row.metadata ? (
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded(expanded === row.id ? null : row.id)
                      }
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {expanded === row.id ? "Hide" : "View"}
                    </button>
                  ) : (
                    "—"
                  )}
                  {expanded === row.id && row.metadata ? (
                    <pre className="mt-2 max-w-md overflow-auto rounded-xl bg-muted p-3 text-xs text-foreground">
                      {JSON.stringify(row.metadata, null, 2)}
                    </pre>
                  ) : null}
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
