"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi, postApi } from "@/src/lib/api/client";
import { ApiClientError } from "@/src/lib/api/client";
import { Button } from "@/src/components/ui/button";
import {
  AdminCard,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "./primitives";

const detailSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  locale: z.string(),
  status: z.string(),
  emailVerifiedAt: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  sessionVersion: z.number(),
  counts: z.object({
    apiKeys: z.number(),
    subscriptions: z.number(),
    charts: z.number(),
    pendingTokens: z.number(),
  }),
});

const actionSchema = z.object({
  id: z.string(),
  status: z.string(),
  unchanged: z.boolean(),
});

type Detail = z.output<typeof detailSchema>;

function fmt(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function UserDetail({ id }: { id: string }) {
  const [user, setUser] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      setUser(await getApi(`/api/admin/users/${id}`, detailSchema, "en"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load user.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  async function act(action: "delete" | "restore") {
    const verb = action === "delete" ? "delete" : "restore";
    if (
      !window.confirm(
        `${action === "delete" ? "Delete" : "Restore"} account ${user?.email}?`,
      )
    ) {
      return;
    }
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await postApi(
        `/api/admin/users/${id}/actions`,
        actionSchema,
        "en",
        { action },
      );
      setNotice(
        result.unchanged
          ? `Account already ${result.status}.`
          : `Account ${verb}d.`,
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : "Action failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading && !user) return <LoadingState label="Loading user…" />;
  if (error && !user)
    return <ErrorState message={error} onRetry={() => void load()} />;
  if (!user) return <EmptyState message="User not found." />;

  const rows: [string, string][] = [
    ["Email", user.email],
    ["Name", user.name ?? "—"],
    ["Locale", user.locale],
    ["Status", user.status],
    ["Email verified", user.emailVerifiedAt ? fmt(user.emailVerifiedAt) : "No"],
    ["Registered", fmt(user.createdAt)],
    ["Last login", fmt(user.lastLoginAt)],
    ["Profile updated", fmt(user.updatedAt)],
    ["Session version", String(user.sessionVersion)],
  ];

  return (
    <div>
      <PageHeader
        title={user.name ?? user.email}
        description={user.email}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.status} />
            <Link
              href="/admin/users"
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Back to users
            </Link>
            {user.status === "active" ? (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void act("delete")}
              >
                Delete account
              </Button>
            ) : (
              <Button
                variant="gold"
                disabled={busy}
                onClick={() => void act("restore")}
              >
                Restore account
              </Button>
            )}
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

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            Account information
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium text-foreground">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </AdminCard>

        <AdminCard>
          <h2 className="text-sm font-semibold text-foreground">
            Related data
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ["API keys", user.counts.apiKeys],
              ["Subscriptions", user.counts.subscriptions],
              ["Saved charts", user.counts.charts],
              ["Pending account tokens", user.counts.pendingTokens],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            Deleting an account sets <code>deletedAt</code> and increments the
            session version, which immediately invalidates all sessions. Related
            rows (tokens, keys, charts) are preserved for audit and cascade only
            on hard deletion, which the admin panel never performs.
          </p>
        </AdminCard>
      </div>
    </div>
  );
}
