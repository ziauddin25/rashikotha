"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
import {
  AdminCard,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
  StatCard,
} from "./primitives";

const statusSchema = z.object({
  provider: z.string(),
  configured: z.boolean(),
  message: z.string(),
});

const rowSchema = z.record(z.string(), z.union([z.string(), z.number()]));

const overviewSchema = z.object({
  totals: z.object({
    visitors: z.number(),
    newVisitors: z.number(),
    sessions: z.number(),
    pageViews: z.number(),
    avgSessionDurationSec: z.number(),
    engagementRate: z.number(),
  }),
  daily: z.array(
    z.object({
      date: z.string(),
      visitors: z.number(),
      pageViews: z.number(),
      sessions: z.number(),
    }),
  ),
  newVsReturning: z.array(rowSchema),
});

const pagesSchema = z.array(rowSchema);
const breakdownsSchema = z.record(z.string(), z.array(rowSchema));

type Overview = z.output<typeof overviewSchema>;
type Rows = z.output<typeof rowSchema>[];

function isoDaysAgo(days: number) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const PRESETS = [
  { label: "Today", days: 0 },
  { label: "Yesterday", days: -1 },
  { label: "Last 7 days", days: 6 },
  { label: "Last 30 days", days: 29 },
  { label: "Last 90 days", days: 89 },
] as const;

function formatDuration(seconds: number) {
  if (!seconds) return "0s";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
}

function categorizePath(path: string) {
  const clean = path.split("?")[0];
  const locale =
    clean.startsWith("/bn") || clean === "/bn"
      ? "bn"
      : clean.startsWith("/en")
        ? "en"
        : clean.startsWith("/hi")
          ? "hi"
          : "bn";
  const rest = clean.replace(/^\/(bn|en|hi)/, "") || "/";
  if (rest === "/") return { category: "homepage", locale, period: null, sign: null };
  if (rest.startsWith("/daily/"))
    return { category: "daily", locale, period: "daily", sign: rest.split("/")[2] ?? null };
  if (rest.startsWith("/weekly/"))
    return { category: "weekly", locale, period: "weekly", sign: rest.split("/")[2] ?? null };
  if (rest.startsWith("/monthly/"))
    return { category: "monthly", locale, period: "monthly", sign: rest.split("/")[2] ?? null };
  if (rest.startsWith("/yearly/"))
    return { category: "yearly", locale, period: "yearly", sign: rest.split("/")[2] ?? null };
  if (rest.startsWith("/panjika"))
    return { category: "panjika", locale, period: null, sign: null };
  if (rest.startsWith("/zodiac"))
    return { category: "zodiac", locale, period: null, sign: null };
  if (rest.startsWith("/search") || rest.includes("q="))
    return { category: "search", locale, period: null, sign: null };
  return { category: "other", locale, period: null, sign: null };
}

function BreakdownTable({ title, rows }: { title: string; rows: Rows }) {
  if (rows.length === 0) return null;
  const dimension = Object.keys(rows[0]).find((k) => k !== "totalUsers" && k !== "sessions" && k !== "screenPageViews");
  return (
    <AdminCard className="p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <tbody className="divide-y divide-border">
            {rows.slice(0, 10).map((row, i) => (
              <tr key={i}>
                <td className="py-1.5 pr-3 text-foreground">
                  {dimension ? String(row[dimension] || "(not set)") : "—"}
                </td>
                <td className="py-1.5 pr-3 text-right text-muted-foreground">
                  {Number(row.totalUsers ?? 0).toLocaleString()}
                </td>
                <td className="py-1.5 text-right text-muted-foreground">
                  {Number(row.screenPageViews ?? 0).toLocaleString()} pv
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}

export function AnalyticsPanel() {
  const [status, setStatus] = useState<z.output<typeof statusSchema> | null>(null);
  const [preset, setPreset] = useState<number>(29);
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [overview, setOverview] = useState<Overview | null>(null);
  const [pages, setPages] = useState<Rows | null>(null);
  const [breakdowns, setBreakdowns] = useState<Record<string, Rows> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const range = useMemo(() => {
    if (preset === -1) {
      return { from: custom.from || isoDaysAgo(29), to: custom.to || todayIso() };
    }
    if (preset === -2) {
      const y = isoDaysAgo(1);
      return { from: y, to: y };
    }
    if (preset === 0) return { from: todayIso(), to: todayIso() };
    return { from: isoDaysAgo(preset), to: todayIso() };
  }, [preset, custom]);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const s = await getApi("/api/admin/analytics/status", statusSchema, "en");
      setStatus(s);
      if (!s.configured) {
        setOverview(null);
        setPages(null);
        setBreakdowns(null);
        return;
      }
      const params = `from=${range.from}&to=${range.to}`;
      const [o, p, b] = await Promise.all([
        getApi(`/api/admin/analytics/overview?${params}`, overviewSchema, "en"),
        getApi(`/api/admin/analytics/pages?${params}`, pagesSchema, "en"),
        getApi(`/api/admin/analytics/breakdowns?${params}`, breakdownsSchema, "en"),
      ]);
      setOverview(o);
      setPages(p);
      setBreakdowns(b);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to load analytics.",
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  const categorized = useMemo(() => {
    if (!pages) return null;
    const agg = new Map<string, { views: number; visitors: number }>();
    const localeAgg = new Map<string, number>();
    const periodSigns = new Map<string, Map<string, number>>();
    for (const row of pages) {
      const path = String(row.pagePath ?? "");
      const views = Number(row.screenPageViews ?? 0);
      const info = categorizePath(path);
      const key = info.category;
      const cur = agg.get(key) ?? { views: 0, visitors: 0 };
      cur.views += views;
      cur.visitors += Number(row.totalUsers ?? 0);
      agg.set(key, cur);
      localeAgg.set(info.locale, (localeAgg.get(info.locale) ?? 0) + views);
      if (info.period && info.sign) {
        const inner = periodSigns.get(info.period) ?? new Map<string, number>();
        inner.set(info.sign, (inner.get(info.sign) ?? 0) + views);
        periodSigns.set(info.period, inner);
      }
    }
    return { agg, localeAgg, periodSigns };
  }, [pages]);

  const maxDaily = overview
    ? Math.max(1, ...overview.daily.map((d) => d.pageViews))
    : 1;

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Website traffic from Google Analytics 4 (server-side Data API)."
      />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setPreset(p.days === -1 ? -2 : p.days)}
            className={`rounded-xl border px-3 py-2 text-sm font-medium ${
              preset === (p.days === -1 ? -2 : p.days)
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPreset(-1)}
          className={`rounded-xl border px-3 py-2 text-sm font-medium ${
            preset === -1
              ? "border-primary bg-primary/10 text-foreground"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          Custom
        </button>
        {preset === -1 ? (
          <div className="flex items-end gap-2">
            <Field label="From">
              <input
                type="date"
                className={inputClass}
                value={custom.from}
                onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
              />
            </Field>
            <Field label="To">
              <input
                type="date"
                className={inputClass}
                value={custom.to}
                onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
              />
            </Field>
          </div>
        ) : null}
      </div>

      {status && !status.configured ? (
        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            Analytics not configured
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{status.message}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Create a GA4 property and note the numeric Property ID.</li>
            <li>
              In Google Cloud, create a service account, enable the{" "}
              <em>Google Analytics Data API</em>, and add the service-account
              email as a Viewer on the GA4 property.
            </li>
            <li>
              Set <code>GA4_PROPERTY_ID</code>, <code>GA4_CLIENT_EMAIL</code>,
              and <code>GA4_PRIVATE_KEY</code> (PEM, newlines as{" "}
              <code>{"\\n"}</code>) in the environment.
            </li>
          </ol>
        </AdminCard>
      ) : null}

      {loading && !overview && status?.configured ? (
        <LoadingState label="Loading analytics…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : overview && status?.configured ? (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Visitors" value={overview.totals.visitors} />
            <StatCard label="New visitors" value={overview.totals.newVisitors} />
            <StatCard label="Sessions" value={overview.totals.sessions} />
            <StatCard label="Page views" value={overview.totals.pageViews} />
            <StatCard
              label="Avg session"
              value={formatDuration(overview.totals.avgSessionDurationSec)}
            />
            <StatCard
              label="Engagement rate"
              value={`${(overview.totals.engagementRate * 100).toFixed(1)}%`}
            />
          </div>

          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Traffic over time
            </h2>
            <div className="mt-3 flex h-28 items-end gap-1">
              {overview.daily.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.pageViews} views, ${day.visitors} visitors`}
                  className="flex-1 rounded-t bg-primary/70"
                  style={{
                    height: `${Math.max(3, (day.pageViews / maxDaily) * 100)}%`,
                  }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>{overview.daily[0]?.date ?? ""}</span>
              <span>{overview.daily.at(-1)?.date ?? ""}</span>
            </div>
          </AdminCard>

          {categorized ? (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <AdminCard>
                  <h2 className="text-sm font-semibold text-foreground">
                    RashiKotha sections
                  </h2>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                          <th className="py-1.5 pr-3">Section</th>
                          <th className="py-1.5 pr-3 text-right">Views</th>
                          <th className="py-1.5 text-right">Visitors</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[...categorized.agg.entries()]
                          .sort((a, b) => b[1].views - a[1].views)
                          .map(([key, val]) => (
                            <tr key={key}>
                              <td className="py-1.5 pr-3 capitalize">{key}</td>
                              <td className="py-1.5 pr-3 text-right">
                                {val.views.toLocaleString()}
                              </td>
                              <td className="py-1.5 text-right">
                                {val.visitors.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </AdminCard>

                <AdminCard>
                  <h2 className="text-sm font-semibold text-foreground">
                    Language traffic
                  </h2>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <tbody className="divide-y divide-border">
                        {[...categorized.localeAgg.entries()]
                          .sort((a, b) => b[1] - a[1])
                          .map(([locale, views]) => (
                            <tr key={locale}>
                              <td className="py-1.5 pr-3 uppercase">{locale}</td>
                              <td className="py-1.5 text-right">
                                {views.toLocaleString()} views
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </AdminCard>
              </div>

              {["daily", "weekly", "monthly", "yearly"].map((period) => {
                const signs = categorized.periodSigns.get(period);
                if (!signs || signs.size === 0) return null;
                return (
                  <AdminCard key={period}>
                    <h2 className="text-sm font-semibold capitalize text-foreground">
                      Most viewed {period} horoscope signs
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[...signs.entries()]
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 12)
                        .map(([sign, views]) => (
                          <span
                            key={sign}
                            className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground"
                          >
                            {sign} · {views.toLocaleString()}
                          </span>
                        ))}
                    </div>
                  </AdminCard>
                );
              })}
            </>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <AdminCard>
              <h2 className="text-sm font-semibold text-foreground">
                New vs returning visitors
              </h2>
              <div className="mt-3 overflow-x-auto">
                <DataTable head={["Type", "Visitors", "Sessions"]}>
                  {overview.newVsReturning.map((row, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2 capitalize">
                        {String(row.newVsReturning ?? "unknown")}
                      </td>
                      <td className="px-4 py-2">
                        {Number(row.totalUsers ?? 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-2">
                        {Number(row.sessions ?? 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </DataTable>
              </div>
            </AdminCard>

            <AdminCard>
              <h2 className="text-sm font-semibold text-foreground">
                Most visited pages
              </h2>
              <div className="mt-3 max-h-96 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="py-1.5 pr-3">Path</th>
                      <th className="py-1.5 pr-3 text-right">Views</th>
                      <th className="py-1.5 text-right">Visitors</th>
                      <th className="py-1.5 text-right">Avg time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(pages ?? []).slice(0, 30).map((row, i) => (
                      <tr key={i}>
                        <td className="max-w-[220px] truncate py-1.5 pr-3 font-mono text-xs text-foreground">
                          {String(row.pagePath ?? "")}
                        </td>
                        <td className="py-1.5 pr-3 text-right">
                          {Number(row.screenPageViews ?? 0).toLocaleString()}
                        </td>
                        <td className="py-1.5 pr-3 text-right">
                          {Number(row.totalUsers ?? 0).toLocaleString()}
                        </td>
                        <td className="py-1.5 text-right text-muted-foreground">
                          {formatDuration(Number(row.averageSessionDuration ?? 0))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          </div>

          {breakdowns ? (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Traffic breakdowns
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <BreakdownTable title="Country" rows={breakdowns.country ?? []} />
                <BreakdownTable title="City" rows={breakdowns.city ?? []} />
                <BreakdownTable title="Device" rows={breakdowns.deviceCategory ?? []} />
                <BreakdownTable title="Browser" rows={breakdowns.browser ?? []} />
                <BreakdownTable title="OS" rows={breakdowns.operatingSystem ?? []} />
                <BreakdownTable title="Language" rows={breakdowns.language ?? []} />
                <BreakdownTable title="Source" rows={breakdowns.sessionSource ?? []} />
                <BreakdownTable title="Medium" rows={breakdowns.sessionMedium ?? []} />
              </div>
            </div>
          ) : null}

          {!overview.daily.length ? (
            <EmptyState message="No analytics data for this range." />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
