import { SignJWT, importPKCS8 } from "jose";
import { z } from "zod";
import { ApiError } from "@/src/lib/api/http";

export const analyticsRangeSchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
  })
  .strict()
  .refine((v) => v.from <= v.to, { message: "from must be <= to" })
  .refine(
    (v) =>
      Date.parse(v.to) - Date.parse(v.from) <= 366 * 24 * 60 * 60 * 1000,
    { message: "Range too large" },
  );

export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;

type ProviderStatus = {
  provider: "ga4" | "none";
  configured: boolean;
  message: string;
};

function ga4Config() {
  const propertyId = process.env.GA4_PROPERTY_ID?.trim();
  const clientEmail = process.env.GA4_CLIENT_EMAIL?.trim();
  const privateKey = process.env.GA4_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!propertyId || !clientEmail || !privateKey) return null;
  return { propertyId, clientEmail, privateKey };
}

export function analyticsStatus(): ProviderStatus {
  const config = ga4Config();
  if (!config) {
    return {
      provider: "none",
      configured: false,
      message:
        "Google Analytics 4 is not configured. Set GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, and GA4_PRIVATE_KEY.",
    };
  }
  return {
    provider: "ga4",
    configured: true,
    message: `GA4 property ${config.propertyId} configured.`,
  };
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function ga4AccessToken(config: {
  clientEmail: string;
  privateKey: string;
}): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }
  const key = await importPKCS8(config.privateKey, "RS256");
  const now = Math.floor(Date.now() / 1000);
  const jwt = await new SignJWT({ scope: "https://www.googleapis.com/auth/analytics.readonly" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(config.clientEmail)
    .setSubject(config.clientEmail)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!response.ok) {
    throw new ApiError("Analytics authentication failed.", "ANALYTICS_ERROR", 502);
  }
  const data = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new ApiError("Analytics token missing.", "ANALYTICS_ERROR", 502);
  }
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

type RunReportRequest = {
  dimensions?: { name: string }[];
  metrics: { name: string }[];
  orderBys?: { metric?: { metricName: string }; desc?: boolean }[];
  limit?: number;
};

type RunReportResponse = {
  rows?: {
    dimensionValues: { value: string }[];
    metricValues: { value: string }[];
  }[];
  totals?: { metricValues: { value: string }[] }[];
};

async function runReport(
  range: AnalyticsRange,
  request: RunReportRequest,
): Promise<RunReportResponse> {
  const config = ga4Config();
  if (!config) {
    throw new ApiError(
      "Analytics provider is not configured.",
      "ANALYTICS_NOT_CONFIGURED",
      503,
    );
  }
  const token = await ga4AccessToken(config);
  const response = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${config.propertyId}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: range.from, endDate: range.to }],
        dimensions: request.dimensions ?? [],
        metrics: request.metrics,
        orderBys: request.orderBys,
        limit: request.limit ?? 100,
      }),
      cache: "no-store",
    },
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("GA4 runReport failed:", response.status, detail.slice(0, 300));
    throw new ApiError(
      "Analytics report request failed.",
      "ANALYTICS_ERROR",
      502,
    );
  }
  return (await response.json()) as RunReportResponse;
}

function num(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function rowsToObjects(
  report: RunReportResponse,
  dimensions: string[],
  metrics: string[],
) {
  return (report.rows ?? []).map((row) => {
    const out: Record<string, string | number> = {};
    dimensions.forEach((name, i) => {
      out[name] = row.dimensionValues[i]?.value ?? "";
    });
    metrics.forEach((name, i) => {
      out[name] = num(row.metricValues[i]?.value);
    });
    return out;
  });
}

export async function getAnalyticsOverview(range: AnalyticsRange) {
  const [totals, daily, newVsReturning] = await Promise.all([
    runReport(range, {
      metrics: [
        { name: "totalUsers" },
        { name: "newUsers" },
        { name: "sessions" },
        { name: "screenPageViews" },
        { name: "averageSessionDuration" },
        { name: "engagementRate" },
      ],
    }),
    runReport(range, {
      dimensions: [{ name: "date" }],
      metrics: [
        { name: "totalUsers" },
        { name: "screenPageViews" },
        { name: "sessions" },
      ],
      limit: 400,
    }),
    runReport(range, {
      dimensions: [{ name: "newVsReturning" }],
      metrics: [{ name: "totalUsers" }, { name: "sessions" }],
      limit: 5,
    }),
  ]);

  const totalRow = totals.totals?.[0]?.metricValues ?? [];
  const metric = (i: number) => num(totalRow[i]?.value);

  return {
    totals: {
      visitors: metric(0),
      newVisitors: metric(1),
      sessions: metric(2),
      pageViews: metric(3),
      avgSessionDurationSec: metric(4),
      engagementRate: metric(5),
    },
    daily: rowsToObjects(daily, ["date"], ["totalUsers", "screenPageViews", "sessions"]).map(
      (row) => ({
        date: String(row.date),
        visitors: row.totalUsers as number,
        pageViews: row.screenPageViews as number,
        sessions: row.sessions as number,
      }),
    ),
    newVsReturning: rowsToObjects(newVsReturning, ["newVsReturning"], [
      "totalUsers",
      "sessions",
    ]),
  };
}

export async function getAnalyticsPages(range: AnalyticsRange, limit = 25) {
  const report = await runReport(range, {
    dimensions: [{ name: "pagePath" }],
    metrics: [
      { name: "screenPageViews" },
      { name: "totalUsers" },
      { name: "averageSessionDuration" },
    ],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit,
  });
  return rowsToObjects(report, ["pagePath"], [
    "screenPageViews",
    "totalUsers",
    "averageSessionDuration",
  ]);
}

const BREAKDOWN_DIMENSIONS = [
  "country",
  "city",
  "deviceCategory",
  "browser",
  "operatingSystem",
  "language",
  "sessionSource",
  "sessionMedium",
] as const;

export async function getAnalyticsBreakdowns(range: AnalyticsRange) {
  const reports = await Promise.all(
    BREAKDOWN_DIMENSIONS.map((dimension) =>
      runReport(range, {
        dimensions: [{ name: dimension }],
        metrics: [{ name: "totalUsers" }, { name: "sessions" }, { name: "screenPageViews" }],
        orderBys: [{ metric: { metricName: "totalUsers" }, desc: true }],
        limit: 15,
      }).then((report) => ({
        dimension,
        rows: rowsToObjects(report, [dimension], [
          "totalUsers",
          "sessions",
          "screenPageViews",
        ]),
      })),
    ),
  );
  return Object.fromEntries(reports.map((r) => [r.dimension, r.rows]));
}
