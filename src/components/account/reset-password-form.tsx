"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { Link } from "@/src/i18n/navigation";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const responseSchema = z.object({ reset: z.literal(true) });

export function ResetPasswordForm({
  locale,
  token,
  labels,
}: {
  locale: AppLocale;
  token: string;
  labels: {
    newPassword: string;
    confirmPassword: string;
    mismatch: string;
    submit: string;
    submitting: string;
    success: string;
    invalidToken: string;
    backToAccount: string;
    unavailable: string;
  };
}) {
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password") ?? "");
    if (password !== String(values.get("confirmPassword") ?? "")) {
      setError(labels.mismatch);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await postApi("/api/v1/account/reset-password", responseSchema, locale, {
        token,
        password,
      });
      setComplete(true);
      form.reset();
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.code === "INVALID_TOKEN") {
        setError(labels.invalidToken);
      } else {
        setError(labels.unavailable);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
        <p className="text-body text-muted-foreground">{labels.invalidToken}</p>
        <Link
          href="/account"
          locale={locale}
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {labels.backToAccount}
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      {complete ? (
        <div className="space-y-4">
          <p role="status" className="text-body">
            {labels.success}
          </p>
          <Link
            href="/account"
            locale={locale}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {labels.backToAccount}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="text-small font-semibold">
              {labels.newPassword}
            </label>
            <input
              id="reset-password"
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
            />
          </div>
          <div>
            <label
              htmlFor="reset-confirm-password"
              className="text-small font-semibold"
            >
              {labels.confirmPassword}
            </label>
            <input
              id="reset-confirm-password"
              name="confirmPassword"
              type="password"
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 w-full rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? labels.submitting : labels.submit}
          </button>
          <ApiFeedback error={error} />
        </form>
      )}
    </div>
  );
}
