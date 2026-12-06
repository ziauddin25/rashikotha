"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const responseSchema = z.object({ sent: z.boolean() });

export function EmailChangeForm({
  locale,
  currentEmail,
  labels,
}: {
  locale: AppLocale;
  currentEmail: string;
  labels: {
    title: string;
    description: string;
    newEmail: string;
    password: string;
    submit: string;
    submitting: string;
    sent: string;
    notConfigured: string;
    emailInUse: string;
    unchanged: string;
    incorrectPassword: string;
    unavailable: string;
  };
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await postApi(
        "/api/v1/account/change-email",
        responseSchema,
        locale,
        {
          email: String(values.get("email") ?? ""),
          password: String(values.get("password") ?? ""),
        },
      );
      setNotice(result.sent ? labels.sent : labels.notConfigured);
      form.reset();
    } catch (cause) {
      if (cause instanceof ApiClientError) {
        if (cause.code === "EMAIL_IN_USE") {
          setError(labels.emailInUse);
          return;
        }
        if (cause.code === "EMAIL_UNCHANGED") {
          setError(labels.unchanged);
          return;
        }
        if (cause.code === "INVALID_CREDENTIALS") {
          setError(labels.incorrectPassword);
          return;
        }
      }
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="text-h3 font-semibold">{labels.title}</h2>
      <p className="mt-1 text-small text-muted-foreground">
        {labels.description}
      </p>
      <p className="mt-2 text-small text-muted-foreground">{currentEmail}</p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="email-new" className="text-small font-semibold">
            {labels.newEmail}
          </label>
          <input
            id="email-new"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
          />
        </div>
        <div>
          <label htmlFor="email-password" className="text-small font-semibold">
            {labels.password}
          </label>
          <input
            id="email-password"
            name="password"
            type="password"
            required
            maxLength={72}
            autoComplete="current-password"
            className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? labels.submitting : labels.submit}
        </button>
        {notice ? (
          <p role="status" className="text-small font-medium text-primary">
            {notice}
          </p>
        ) : null}
        <ApiFeedback error={error} />
      </form>
    </section>
  );
}
