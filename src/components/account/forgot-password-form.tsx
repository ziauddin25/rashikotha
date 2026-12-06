"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { Link } from "@/src/i18n/navigation";
import { postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const responseSchema = z.object({ requested: z.literal(true) });

export function ForgotPasswordForm({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    email: string;
    submit: string;
    submitting: string;
    sent: string;
    backToAccount: string;
    unavailable: string;
  };
}) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    try {
      const email = String(new FormData(form).get("email") ?? "");
      await postApi(
        "/api/v1/account/forgot-password",
        responseSchema,
        locale,
        { email },
      );
      setSent(true);
      form.reset();
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      {sent ? (
        <div className="space-y-4">
          <p role="status" className="text-body">
            {labels.sent}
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
            <label htmlFor="forgot-email" className="text-small font-semibold">
              {labels.email}
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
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
