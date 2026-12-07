"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
import {
  AdminCard,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "./primitives";

const healthSchema = z.object({
  checks: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      message: z.string(),
      checkedAt: z.string(),
    }),
  ),
  environment: z.object({
    nodeEnv: z.string(),
    vercel: z.boolean(),
    authSecret: z.boolean(),
    cronSecret: z.boolean(),
    adminUserId: z.boolean(),
  }),
});

type Health = z.output<typeof healthSchema>;

export function HealthPanel() {
  const [data, setData] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const result = await getApi("/api/admin/health", healthSchema, "en");
      setData(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to run health checks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="System Health"
        description="Live service checks. Configuration values are never displayed."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Re-check
          </button>
        }
      />

      {loading && !data ? (
        <LoadingState label="Running health checks…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : data ? (
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.checks.map((check) => (
              <AdminCard key={check.name} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    {check.name}
                  </h2>
                  <StatusBadge status={check.status} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {check.message}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Checked{" "}
                  {new Date(check.checkedAt).toLocaleTimeString("en-US", {
                    timeZone: "Asia/Dhaka",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              </AdminCard>
            ))}
          </div>

          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Environment
            </h2>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {[
                ["NODE_ENV", data.environment.nodeEnv],
                ["Vercel", data.environment.vercel ? "yes" : "no"],
                ["AUTH_SECRET", data.environment.authSecret ? "set" : "missing"],
                ["CRON_SECRET", data.environment.cronSecret ? "set" : "missing"],
                ["ADMIN_USER_ID", data.environment.adminUserId ? "set" : "missing"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </AdminCard>
        </div>
      ) : null}
    </div>
  );
}
