"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const responseSchema = z.object({ changed: z.literal(true) });

export function PasswordChangeForm({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    title: string;
    description: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    passwordHint: string;
    mismatch: string;
    submit: string;
    submitting: string;
    success: string;
    incorrectPassword: string;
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
    const newPassword = String(values.get("newPassword") ?? "");
    if (newPassword !== String(values.get("confirmPassword") ?? "")) {
      setError(labels.mismatch);
      return;
    }

    setBusy(true);
    setError(null);
    setComplete(false);
    try {
      await postApi(
        "/api/v1/account/change-password",
        responseSchema,
        locale,
        {
          currentPassword: String(values.get("currentPassword") ?? ""),
          newPassword,
        },
      );
      setComplete(true);
      form.reset();
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.code === "INVALID_CREDENTIALS") {
        setError(labels.incorrectPassword);
      } else {
        setError(labels.unavailable);
      }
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
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="password-current"
            className="text-small font-semibold"
          >
            {labels.currentPassword}
          </label>
          <input
            id="password-current"
            name="currentPassword"
            type="password"
            required
            maxLength={72}
            autoComplete="current-password"
            className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
          />
        </div>
        <div>
          <label htmlFor="password-new" className="text-small font-semibold">
            {labels.newPassword}
          </label>
          <input
            id="password-new"
            name="newPassword"
            type="password"
            required
            minLength={12}
            maxLength={72}
            autoComplete="new-password"
            aria-describedby="password-new-hint"
            className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
          />
          <p
            id="password-new-hint"
            className="mt-2 text-small text-muted-foreground"
          >
            {labels.passwordHint}
          </p>
        </div>
        <div>
          <label
            htmlFor="password-confirm"
            className="text-small font-semibold"
          >
            {labels.confirmPassword}
          </label>
          <input
            id="password-confirm"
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
          className="min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? labels.submitting : labels.submit}
        </button>
        {complete ? (
          <p role="status" className="text-small font-medium text-primary">
            {labels.success}
          </p>
        ) : null}
        <ApiFeedback error={error} />
      </form>
    </section>
  );
}
