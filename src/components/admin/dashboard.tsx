"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
import {
  AdminCard,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from "./primitives";

const overviewSchema = z.object({
  date: z.string(),
  signs: z.object({ total: z.number(), expected: z.number() }),
  horoscopes: z.object({
    total: z.number(),
    published: z.number(),
    draft: z.number(),
    archived: z.number(),
    byPeriod: z.record(z.string(), z.number()),
  }),
  today: z.object({
    date: z.string(),
    publishedDaily: z.number(),
    expectedDaily: z.number(),
  }),
  generation: z.object({
    last: z
      .object({
        createdAt: z.string(),
        status: z.string(),
        model: z.string(),
      })
      .nullable(),
    last24h: z.record(z.string(), z.number()),
    recent: z.array(
      z.object({
        id: z.string(),
        kind: z.string(),
        locale: z.string(),
        model: z.string(),
        status: z.string(),
        tokens: z.number(),
        retries: z.number(),
        createdAt: z.string(),
      }),
    ),
  }),
  activity: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      entityType: z.string().nullable(),
      entityId: z.string().nullable(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  health: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      message: z.string(),
    }),
  ),
});

type Overview = z.output<typeof overviewSchema>;

const quickLinks = [
  { href: "/admin/horoscopes", label: "Manage horoscopes" },
  { href: "/admin/generation", label: "AI generation" },
  { href: "/admin/health", label: "System health" },
  { href: "/admin/activity", label: "Activity logs" },
];

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function Dashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const result = await getApi("/api/admin/overview", overviewSchema, "en");
      setData(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load overview.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  if (loading && !data) return <LoadingState label="Loading dashboard…" />;
  if (error && !data) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }
  if (!data) return <EmptyState message="No data available." />;

  const failed24h =
    (data.generation.last24h.failed ?? 0) +
    (data.generation.last24h.rejected ?? 0);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`Dhaka date: ${data.date}`}
        actions={
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Refresh
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Zodiac signs"
          value={`${data.signs.total}/${data.signs.expected}`}
          hint="Seeded sign catalog"
        />
        <StatCard
          label="Horoscope records"
          value={data.horoscopes.total}
          hint={`${data.horoscopes.published} published · ${data.horoscopes.draft} draft · ${data.horoscopes.archived} archived`}
        />
        <StatCard
          label="Today coverage"
          value={`${data.today.publishedDaily}/${data.today.expectedDaily}`}
          hint="Published daily rows (12 signs × 3 locales)"
        />
        <StatCard
          label="Generation (24h)"
          value={failed24h}
          hint={`${data.generation.last24h.passed ?? 0} passed · ${data.generation.last24h.failed ?? 0} failed · ${data.generation.last24h.rejected ?? 0} rejected`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <AdminCard className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-foreground">
            Recent generation activity
          </h2>
          {data.generation.recent.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No generation logs yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.generation.recent.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <StatusBadge status={row.status} />
                    <span className="font-medium text-foreground">
                      {row.kind}
                    </span>
                    <span className="text-muted-foreground">
                      {row.locale} · {row.model}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(row.createdAt)} · {row.tokens} tokens ·{" "}
                    {row.retries} retries
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            System health
          </h2>
          <ul className="mt-3 space-y-2">
            {data.health.map((check) => (
              <li
                key={check.name}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="truncate text-muted-foreground">
                  {check.name}
                </span>
                <StatusBadge status={check.status} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Last generation:{" "}
            {data.generation.last
              ? `${formatDateTime(data.generation.last.createdAt)} (${data.generation.last.status})`
              : "none"}
          </p>
        </AdminCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            Recent admin activity
          </h2>
          {data.activity.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No admin actions recorded yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.activity.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {row.action}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(row.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            Quick actions
          </h2>
          <div className="mt-3 grid gap-2">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(data.horoscopes.byPeriod).map(([period, count]) => (
              <span
                key={period}
                className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground"
              >
                {period}: {count}
              </span>
            ))}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
