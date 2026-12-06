"use client";

import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { EmailChangeForm } from "@/src/components/account/email-change-form";
import { PasswordChangeForm } from "@/src/components/account/password-change-form";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";
import { ApiClientError, getApi, requestApi } from "@/src/lib/api/client";

const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  locale: z.enum(["bn", "en", "hi"]),
});
const profileSchema = z.object({ user: userSchema });

type User = z.output<typeof userSchema>;
type ProfileStatus = "loading" | "ready" | "anonymous" | "error";

export function ProfileSettings({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    loading: string;
    signInRequired: string;
    signInLink: string;
    unavailable: string;
    name: string;
    nameHint: string;
    email: string;
    language: string;
    languageBangla: string;
    languageEnglish: string;
    languageHindi: string;
    save: string;
    saving: string;
    saved: string;
    passwordTitle: string;
    passwordDescription: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    passwordHint: string;
    passwordMismatch: string;
    passwordSubmit: string;
    passwordSubmitting: string;
    passwordSuccess: string;
    passwordIncorrect: string;
    emailChangeTitle: string;
    emailChangeDescription: string;
    newEmail: string;
    emailChangePassword: string;
    emailChangeSubmit: string;
    emailChangeSubmitting: string;
    emailChangeSent: string;
    emailChangeNotConfigured: string;
    emailInUse: string;
    emailUnchanged: string;
  };
}) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<ProfileStatus>("loading");
  const [name, setName] = useState("");
  const [preferredLocale, setPreferredLocale] = useState<AppLocale>(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/account/me", profileSchema, locale, controller.signal)
      .then(({ user: profile }) => {
        setUser(profile);
        setName(profile.name ?? "");
        setPreferredLocale(profile.locale);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiClientError && cause.status === 401) {
          setStatus("anonymous");
          return;
        }
        setError(labels.unavailable);
        setStatus("error");
      });

    return () => controller.abort();
  }, [labels.unavailable, locale]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);

    try {
      const response = await requestApi(
        "/api/v1/account/me",
        profileSchema,
        locale,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: name.trim() || null,
            locale: preferredLocale,
          }),
        },
      );
      setUser(response.user);
      setName(response.user.name ?? "");
      setPreferredLocale(response.user.locale);
      setSaved(true);
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading") {
    return (
      <p role="status" className="text-small text-muted-foreground">
        {labels.loading}
      </p>
    );
  }

  if (status === "anonymous") {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
        <p className="text-body text-muted-foreground">
          {labels.signInRequired}
        </p>
        <Link
          href="/account"
          locale={locale}
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {labels.signInLink}
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      {status === "error" ? (
        <ApiFeedback error={error} />
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="text-small text-muted-foreground">{labels.email}</p>
            <p className="mt-1 text-body font-semibold">{user?.email}</p>
          </div>
          <div>
            <label htmlFor="profile-name" className="text-small font-semibold">
              {labels.name}
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              maxLength={80}
              autoComplete="name"
              aria-describedby="profile-name-hint"
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
            />
            <p
              id="profile-name-hint"
              className="mt-2 text-small text-muted-foreground"
            >
              {labels.nameHint}
            </p>
          </div>
          <div>
            <label
              htmlFor="profile-language"
              className="text-small font-semibold"
            >
              {labels.language}
            </label>
            <select
              id="profile-language"
              value={preferredLocale}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "bn" || value === "en" || value === "hi") {
                  setPreferredLocale(value);
                }
                setSaved(false);
              }}
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
            >
              <option value="bn">{labels.languageBangla}</option>
              <option value="en">{labels.languageEnglish}</option>
              <option value="hi">{labels.languageHindi}</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || status !== "ready"}
            className="min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? labels.saving : labels.save}
          </button>
          {saved ? (
            <p role="status" className="text-small font-medium text-primary">
              {labels.saved}
            </p>
          ) : null}
          <ApiFeedback error={error} />
          </form>
          <PasswordChangeForm
            locale={locale}
            labels={{
              title: labels.passwordTitle,
              description: labels.passwordDescription,
              currentPassword: labels.currentPassword,
              newPassword: labels.newPassword,
              confirmPassword: labels.confirmNewPassword,
              passwordHint: labels.passwordHint,
              mismatch: labels.passwordMismatch,
              submit: labels.passwordSubmit,
              submitting: labels.passwordSubmitting,
              success: labels.passwordSuccess,
              incorrectPassword: labels.passwordIncorrect,
              unavailable: labels.unavailable,
            }}
          />
          <EmailChangeForm
            locale={locale}
            currentEmail={user?.email ?? ""}
            labels={{
              title: labels.emailChangeTitle,
              description: labels.emailChangeDescription,
              newEmail: labels.newEmail,
              password: labels.emailChangePassword,
              submit: labels.emailChangeSubmit,
              submitting: labels.emailChangeSubmitting,
              sent: labels.emailChangeSent,
              notConfigured: labels.emailChangeNotConfigured,
              emailInUse: labels.emailInUse,
              unchanged: labels.emailUnchanged,
              incorrectPassword: labels.passwordIncorrect,
              unavailable: labels.unavailable,
            }}
          />
        </>
      )}
    </div>
  );
}
