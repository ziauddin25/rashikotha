"use client";

import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@/src/i18n/navigation";
import {
  ApiClientError,
  getApi,
  postApi,
  requestApi,
} from "@/src/lib/api/client";
import { type AppLocale } from "@/src/lib/i18n-format";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";

const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  locale: z.enum(["bn", "en", "hi"]),
});
const profileSchema = z.object({ user: userSchema });
const keySchema = z.object({
  id: z.string(),
  key: z.string(),
  dailyLimit: z.number(),
  createdAt: z.string(),
  warning: z.string(),
});
const logoutSchema = z.object({ loggedOut: z.boolean() });
const deletedSchema = z.object({ deleted: z.boolean() });

type User = z.output<typeof userSchema>;

export function AccountPanel({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    name: string;
    email: string;
    password: string;
    register: string;
    login: string;
    switchToLogin: string;
    switchToRegister: string;
    loading: string;
    unavailable: string;
    signedIn: string;
    signOut: string;
    createKey: string;
    keyCreated: string;
    copyKey: string;
    copied: string;
    deleteAccount: string;
    confirmDelete: string;
    deleteConfirmInput: string;
    delete: string;
    cancel: string;
    apiLink: string;
  };
}) {
  const [user, setUser] = useState<User | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [registerMode, setRegisterMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyResult, setKeyResult] = useState<z.output<typeof keySchema> | null>(
    null,
  );
  const [deletePrompt, setDeletePrompt] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/account/me", profileSchema, locale, controller.signal)
      .then((response) => setUser(response.user))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiClientError && cause.status !== 401) {
          setError(cause.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setProfileLoaded(true);
      });
    return () => controller.abort();
  }, [locale]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setError(null);
    setKeyResult(null);

    try {
      const path = registerMode
        ? "/api/v1/account/register"
        : "/api/v1/account/login";
      const name = String(values.get("name") ?? "").trim();
      const result = await postApi(path, profileSchema, locale, {
        ...(registerMode && name ? { name } : {}),
        email: String(values.get("email") ?? ""),
        password: String(values.get("password") ?? ""),
        ...(registerMode ? { locale } : {}),
      });
      setUser(result.user);
      form.reset();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError(null);
    try {
      await postApi("/api/v1/account/logout", logoutSchema, locale, {});
      setUser(null);
      setKeyResult(null);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateKey() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      setKeyResult(
        await postApi("/api/v1/account/api-keys", keySchema, locale, {}),
      );
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      await requestApi("/api/v1/account/me", deletedSchema, locale, {
        method: "DELETE",
      });
      setUser(null);
      setKeyResult(null);
      setDeletePrompt(false);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyKey() {
    if (!keyResult) return;
    try {
      await navigator.clipboard.writeText(keyResult.key);
      setCopied(true);
    } catch {
      setError(labels.unavailable);
    }
  }

  if (!profileLoaded) {
    return (
      <p role="status" className="text-small text-muted-foreground">
        {labels.loading}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {user ? (
        <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-small text-muted-foreground">
                {labels.signedIn}
              </p>
              <h2 className="mt-1 text-h3 font-semibold">
                {user.name ?? user.email}
              </h2>
              <p className="text-small text-muted-foreground">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="min-h-11 rounded-xl border border-border px-4 text-small font-semibold hover:bg-muted disabled:opacity-50"
            >
              {labels.signOut}
            </button>
          </div>

          <div className="mt-7 border-t border-border pt-6">
            <h3 className="text-h3 font-semibold">{labels.createKey}</h3>
            <button
              type="button"
              onClick={handleCreateKey}
              disabled={busy}
              className="mt-4 min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {labels.createKey}
            </button>
            {keyResult ? (
              <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
                <p className="text-small font-semibold">{labels.keyCreated}</p>
                <code className="mt-2 block break-all rounded-lg bg-background p-3 text-small">
                  {keyResult.key}
                </code>
                <button
                  type="button"
                  className="mt-3 min-h-10 rounded-lg border border-border px-4 text-small font-semibold hover:bg-muted"
                  onClick={copyKey}
                >
                  {copied ? labels.copied : labels.copyKey}
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Link
              href="/developers"
              locale={locale}
              className="text-small font-semibold text-primary underline-offset-4 hover:underline"
            >
              {labels.apiLink}
            </Link>
            <button
              type="button"
              onClick={() => setDeletePrompt(true)}
              className="min-h-10 rounded-lg px-3 text-small text-destructive hover:bg-destructive/5"
            >
              {labels.deleteAccount}
            </button>
          </div>
          {deletePrompt ? (
            <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-small font-semibold">{labels.confirmDelete}</p>
              <label className="mt-3 block text-small" htmlFor="delete-confirm">
                {labels.deleteConfirmInput}
              </label>
              <input
                id="delete-confirm"
                value={deleteConfirmation}
                onChange={(event) => setDeleteConfirmation(event.target.value)}
                className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3"
                autoComplete="off"
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={busy || deleteConfirmation !== user.email}
                  className="min-h-10 rounded-lg bg-destructive px-4 text-small font-semibold text-white disabled:opacity-50"
                >
                  {labels.delete}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeletePrompt(false);
                    setDeleteConfirmation("");
                  }}
                  className="min-h-10 rounded-lg border border-border px-4 text-small font-semibold"
                >
                  {labels.cancel}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <form
          onSubmit={handleAuth}
          className="rounded-2xl border border-border bg-card p-5 md:p-7"
        >
          <h2 className="text-h3 font-semibold">
            {registerMode ? labels.register : labels.login}
          </h2>
          {registerMode ? (
            <FormField
              id="account-name"
              name="name"
              label={labels.name}
              type="text"
              autoComplete="name"
              maxLength={80}
            />
          ) : null}
          <FormField
            id="account-email"
            name="email"
            label={labels.email}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
          <FormField
            id="account-password"
            name="password"
            label={labels.password}
            type="password"
            autoComplete={registerMode ? "new-password" : "current-password"}
            required
            minLength={registerMode ? 12 : 1}
            maxLength={72}
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-5 min-h-11 w-full rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy
              ? labels.loading
              : registerMode
                ? labels.register
                : labels.login}
          </button>
          <button
            type="button"
            onClick={() => {
              setRegisterMode((current) => !current);
              setError(null);
            }}
            className="mt-4 w-full text-center text-small font-semibold text-primary underline-offset-4 hover:underline"
          >
            {registerMode ? labels.switchToLogin : labels.switchToRegister}
          </button>
        </form>
      )}
      <ApiFeedback error={error} />
    </div>
  );
}

function FormField({
  id,
  name,
  label,
  type,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
}) {
  return (
    <div className="mt-4">
      <label className="text-small font-semibold" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
        {...props}
      />
    </div>
  );
}
