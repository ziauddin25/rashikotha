"use client";

import Link from "next/link";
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
  StatCard,
  StatusBadge,
} from "./primitives";

const statsSchema = z.object({
  total: z.number(),
  newToday: z.number(),
  newThisWeek: z.number(),
  newThisMonth: z.number(),
  active7d: z.number(),
  active30d: z.number(),
  neverLoggedIn: z.number(),
  registrations30d: z.array(z.object({ date: z.string(), count: z.number() })),
});

const listSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      email: z.string(),
      name: z.string().nullable(),
      locale: z.string(),
      status: z.string(),
      emailVerified: z.boolean(),
      createdAt: z.string(),
      lastLoginAt: z.string().nullable(),
      apiKeys: z.number(),
      subscriptions: z.number(),
    }),
  ),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

type Stats = z.output<typeof statsSchema>;
type List = z.output<typeof listSchema>;

function fmt(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  });
}

export function UsersPanel() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<List | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    verified: "",
    from: "",
    to: "",
    sort: "newest",
  });
  const [page, setPage] = useState(1);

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
      const [statsResult, listResult] = await Promise.all([
        getApi("/api/admin/users/stats", statsSchema, "en"),
        getApi(`/api/admin/users?${params.toString()}`, listSchema, "en"),
      ]);
      setStats(statsResult);
      setList(listResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load users.");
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

  const maxReg = stats
    ? Math.max(1, ...stats.registrations30d.map((d) => d.count))
    : 1;

  return (
    <div>
      <PageHeader
        title="Users"
        description="Registered account overview and management."
      />

      {stats ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total users" value={stats.total} />
          <StatCard label="New today" value={stats.newToday} />
          <StatCard label="New this week" value={stats.newThisWeek} />
          <StatCard label="New this month" value={stats.newThisMonth} />
          <StatCard label="Active (7 days)" value={stats.active7d} />
          <StatCard label="Active (30 days)" value={stats.active30d} />
          <StatCard label="Never logged in" value={stats.neverLoggedIn} />
        </div>
      ) : null}

      {stats ? (
        <div className="mb-6 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Registrations — last 30 days
          </h2>
          <div className="mt-3 flex h-24 items-end gap-1">
            {stats.registrations30d.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.count}`}
                className="flex-1 rounded-t bg-primary/70"
                style={{ height: `${Math.max(4, (day.count / maxReg) * 100)}%` }}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <Field label="Search">
          <input
            type="search"
            className={inputClass}
            placeholder="Name or email"
            value={filters.q}
            onChange={(event) => updateFilter("q", event.target.value)}
          />
        </Field>
        <Field label="Status">
          <select
            className={inputClass}
            value={filters.status}
            onChange={(event) => updateFilter("status", event.target.value)}
          >
            <option value="">Active</option>
            <option value="deleted">Deleted</option>
          </select>
        </Field>
        <Field label="Verified">
          <select
            className={inputClass}
            value={filters.verified}
            onChange={(event) => updateFilter("verified", event.target.value)}
          >
            <option value="">All</option>
            <option value="yes">Verified</option>
            <option value="no">Unverified</option>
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
        <Field label="Sort">
          <select
            className={inputClass}
            value={filters.sort}
            onChange={(event) => updateFilter("sort", event.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </Field>
      </div>

      {loading && !list ? (
        <LoadingState label="Loading users…" />
      ) : error && !list ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !list || list.items.length === 0 ? (
        <EmptyState message="No users match the current filters." />
      ) : (
        <>
          <DataTable
            head={[
              "User",
              "Locale",
              "Status",
              "Verified",
              "Registered",
              "Last login",
              "Keys",
              "Subs",
            ]}
          >
            {list.items.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/users/${row.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {row.name ?? row.email}
                  </Link>
                  {row.name ? (
                    <p className="text-xs text-muted-foreground">{row.email}</p>
                  ) : null}
                </td>
                <td className="px-4 py-3 uppercase">{row.locale}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3">{row.emailVerified ? "Yes" : "No"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                  {fmt(row.createdAt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                  {fmt(row.lastLoginAt)}
                </td>
                <td className="px-4 py-3">{row.apiKeys}</td>
                <td className="px-4 py-3">{row.subscriptions}</td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={list.page}
            pageSize={list.pageSize}
            total={list.total}
            onPage={setPage}
          />
        </>
      )}
    </div>
  );
}
