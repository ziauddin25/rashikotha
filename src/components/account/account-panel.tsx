"use client";

import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import {
  ApiClientError,
  getApi,
  postApi,
  requestApi,
} from "@/src/lib/api/client";
import { type AppLocale } from "@/src/lib/i18n-format";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { NotificationSettings } from "@/src/components/account/notification-settings";
import { Link } from "@/src/i18n/navigation";

const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  locale: z.enum(["bn", "en", "hi"]),
  emailVerifiedAt: z.string().nullable(),
});
const profileSchema = z.object({ user: userSchema });
const keySchema = z.object({
  id: z.string(),
  key: z.string(),
  dailyLimit: z.number(),
  createdAt: z.string(),
  warning: z.string(),
});
const apiKeySummarySchema = z.object({
  id: z.string(),
  dailyLimit: z.number(),
  usage: z.number(),
  createdAt: z.string(),
});
const apiKeysSchema = z.object({ apiKeys: z.array(apiKeySummarySchema) });
const logoutSchema = z.object({ loggedOut: z.boolean() });
const deletedSchema = z.object({ deleted: z.boolean() });
const revokedSchema = z.object({ revoked: z.literal(true) });
const verificationSchema = z.object({
  sent: z.boolean(),
  alreadyVerified: z.boolean(),
});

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
    confirmPassword: string;
    passwordMismatch: string;
    register: string;
    login: string;
    switchToLogin: string;
    switchToRegister: string;
    loading: string;
    unavailable: string;
    errorEmailInUse: string;
    errorInvalidCredentials: string;
    errorAuthNotConfigured: string;
    errorRateLimited: string;
    signedIn: string;
    verifyEmailTitle: string;
    verifyEmailBody: string;
    resendVerification: string;
    resendingVerification: string;
    verificationSent: string;
    verificationNotSent: string;
    emailVerified: string;
    forgotPassword: string;
    signOut: string;
    createKey: string;
    apiKeys: string;
    loadingKeys: string;
    noKeys: string;
    keyLabel: string;
    usage: string;
    created: string;
    revokeKey: string;
    revokePrompt: string;
    revoke: string;
    keyCreated: string;
    copyKey: string;
    copied: string;
    deleteAccount: string;
    confirmDelete: string;
    deleteConfirmInput: string;
    delete: string;
    cancel: string;
    apiLink: string;
    notifications: {
      title: string;
      description: string;
      deliveryNotice: string;
      email: string;
      subscribe: string;
      subscribing: string;
      subscribed: string;
      unsubscribe: string;
      noSubscriptions: string;
      loading: string;
      unavailable: string;
    };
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
  const [apiKeys, setApiKeys] = useState<
    z.output<typeof apiKeySummarySchema>[]
  >([]);
  const [apiKeysLoaded, setApiKeysLoaded] = useState(false);
  const [apiKeysError, setApiKeysError] = useState(false);
  const [revokePromptId, setRevokePromptId] = useState<string | null>(null);
  const [deletePrompt, setDeletePrompt] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [copied, setCopied] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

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

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;

    const controller = new AbortController();
    getApi("/api/v1/account/api-keys", apiKeysSchema, locale, controller.signal)
      .then((response) => {
        setApiKeys(response.apiKeys);
        setApiKeysError(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setApiKeysError(true);
        setError(labels.unavailable);
      })
      .finally(() => {
        if (!controller.signal.aborted) setApiKeysLoaded(true);
      });

    return () => controller.abort();
  }, [labels.unavailable, locale, user?.id]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password") ?? "");
    if (registerMode) {
      const confirmPassword = String(values.get("confirmPassword") ?? "");
      if (password !== confirmPassword) {
        setError(labels.passwordMismatch);
        return;
      }
    }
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
        password,
        ...(registerMode ? { locale } : {}),
      });
      setUser(result.user);
      setApiKeysError(false);
      setVerifyMessage(null);
      form.reset();
    } catch (cause) {
      setError(authErrorMessage(cause, labels));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError(null);
    setVerifyMessage(null);
    try {
      await postApi("/api/v1/account/logout", logoutSchema, locale, {});
      setUser(null);
      setKeyResult(null);
      setApiKeys([]);
      setApiKeysLoaded(false);
      setApiKeysError(false);
      setRevokePromptId(null);
    } catch (cause) {
      setError(authErrorMessage(cause, labels));
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    setVerifyBusy(true);
    setError(null);
    setVerifyMessage(null);
    try {
      const result = await postApi(
        "/api/v1/account/resend-verification",
        verificationSchema,
        locale,
        {},
      );
      if (result.alreadyVerified) {
        setUser((current) =>
          current
            ? { ...current, emailVerifiedAt: new Date().toISOString() }
            : current,
        );
        setVerifyMessage(labels.emailVerified);
        return;
      }
      setVerifyMessage(
        result.sent ? labels.verificationSent : labels.verificationNotSent,
      );
    } catch (cause) {
      setError(authErrorMessage(cause, labels));
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleCreateKey() {
    setBusy(true);
    setError(null);
    setCopied(false);
    setApiKeysLoaded(false);
    try {
      const created = await postApi(
        "/api/v1/account/api-keys",
        keySchema,
        locale,
        {},
      );
      setKeyResult(created);
      try {
        const response = await getApi(
          "/api/v1/account/api-keys",
          apiKeysSchema,
          locale,
        );
        setApiKeys(response.apiKeys);
        setApiKeysError(false);
      } catch {
        setApiKeysError(true);
        setError(labels.unavailable);
      }
    } catch {
      setError(labels.unavailable);
    } finally {
      setApiKeysLoaded(true);
      setBusy(false);
    }
  }

  async function handleRevokeApiKey(id: string) {
    setBusy(true);
    setError(null);
    try {
      await requestApi(
        `/api/v1/account/api-keys/${encodeURIComponent(id)}`,
        revokedSchema,
        locale,
        { method: "DELETE" },
      );
      setApiKeys((current) => current.filter((apiKey) => apiKey.id !== id));
      setKeyResult((current) => (current?.id === id ? null : current));
      setCopied(false);
      setRevokePromptId(null);
    } catch {
      setError(labels.unavailable);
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
      setApiKeys([]);
      setApiKeysLoaded(false);
      setApiKeysError(false);
      setRevokePromptId(null);
      setDeletePrompt(false);
    } catch (cause) {
      setError(authErrorMessage(cause, labels));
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
              style={{ background: "#010736" }}
              className="min-h-11 rounded-xl border border-border px-4 text-small font-semibold hover:bg-muted disabled:opacity-50"
            >
              {labels.signOut}
            </button>
          </div>

          {!user.emailVerifiedAt ? (
            <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-small font-semibold">
                {labels.verifyEmailTitle}
              </p>
              <p className="mt-1 text-small text-muted-foreground">
                {labels.verifyEmailBody}
              </p>
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                disabled={verifyBusy}
                style={{ background: "#010736", cursor: "pointer" }}
                className="mt-3 min-h-10 rounded-lg bg-primary px-4 text-small font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {verifyBusy
                  ? labels.resendingVerification
                  : labels.resendVerification}
              </button>
              {verifyMessage ? (
                <p
                  role="status"
                  className="mt-3 text-small font-medium text-primary"
                >
                  {verifyMessage}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-7 border-t border-border pt-6">
            <h3 className="text-h3 font-semibold">{labels.apiKeys}</h3>
            <button
              type="button"
              onClick={handleCreateKey}
              disabled={busy}
              style={{ background: "#010736", cursor: "pointer" }}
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
                  style={{ background: "#010736", cursor: "pointer" }}
                  onClick={copyKey}
                >
                  {copied ? labels.copied : labels.copyKey}
                </button>
              </div>
            ) : null}
            <div className="mt-5">
              {!apiKeysLoaded ? (
                <p role="status" className="text-small text-muted-foreground">
                  {labels.loadingKeys}
                </p>
              ) : apiKeysError ? null : apiKeys.length ? (
                <ul className="space-y-3">
                  {apiKeys.map((apiKey) => (
                    <li
                      key={apiKey.id}
                      className="rounded-xl border border-border p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-small font-semibold">
                            {labels.keyLabel} · {apiKey.id.slice(-6)}
                          </p>
                          <p className="mt-1 text-small text-muted-foreground">
                            {labels.usage}: {apiKey.usage} / {apiKey.dailyLimit}
                          </p>
                          <p className="mt-1 text-small text-muted-foreground">
                            {labels.created}:{" "}
                            {new Date(apiKey.createdAt).toLocaleDateString(
                              locale,
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRevokePromptId(apiKey.id)}
                          disabled={busy}
                          aria-label={`${labels.revokeKey} ${apiKey.id.slice(-6)}`}
                          style={{ background: "#010736", cursor: "pointer" }}
                          className="min-h-10 rounded-lg border border-border px-3 text-small font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
                        >
                          {labels.revokeKey}
                        </button>
                      </div>
                      {revokePromptId === apiKey.id ? (
                        <div className="mt-3 rounded-lg bg-destructive/5 p-3">
                          <p className="text-small">{labels.revokePrompt}</p>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleRevokeApiKey(apiKey.id)}
                              disabled={busy}
                              style={{
                                background: "#010736",
                                cursor: "pointer",
                              }}
                              className="min-h-10 rounded-lg bg-destructive px-4 text-small font-semibold text-white disabled:opacity-50"
                            >
                              {labels.revoke}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevokePromptId(null)}
                              disabled={busy}
                              style={{
                                background: "#010736",
                                cursor: "pointer",
                              }}
                              className="min-h-10 rounded-lg border border-border px-4 text-small font-semibold disabled:opacity-50"
                            >
                              {labels.cancel}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-small text-muted-foreground">
                  {labels.noKeys}
                </p>
              )}
            </div>
          </div>

          <NotificationSettings
            locale={locale}
            email={user.email}
            labels={labels.notifications}
          />

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
            <button
              type="button"
              onClick={() => setDeletePrompt(true)}
              style={{ cursor: "pointer" }}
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
                style={{ outlineColor: "#010736" }}
                className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3"
                autoComplete="off"
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={busy || deleteConfirmation !== user.email}
                  style={{ background: "#010736", cursor: "pointer" }}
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
                  style={{ background: "#010736", cursor: "pointer" }}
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
          {registerMode ? (
            <FormField
              id="account-confirm-password"
              name="confirmPassword"
              label={labels.confirmPassword}
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          ) : null}
          <button
            type="submit"
            disabled={busy}
            style={{ background: "#010736", cursor: "pointer" }}
            className="mt-5 min-h-11 w-full rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy
              ? labels.loading
              : registerMode
                ? labels.register
                : labels.login}
          </button>
          {!registerMode ? (
            <Link
              href="/account/forgot-password"
              locale={locale}
              style={{ color: "#010736" }}
              className="mt-4 block text-center text-small font-semibold text-primary underline-offset-4 hover:underline"
            >
              {labels.forgotPassword}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setRegisterMode((current) => !current);
              setError(null);
              setVerifyMessage(null);
            }}
            style={{ color: "#010736", cursor: "pointer" }}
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

function authErrorMessage(
  cause: unknown,
  labels: {
    errorEmailInUse: string;
    errorInvalidCredentials: string;
    errorAuthNotConfigured: string;
    errorRateLimited: string;
    unavailable: string;
  },
): string {
  if (cause instanceof ApiClientError) {
    switch (cause.code) {
      case "EMAIL_IN_USE":
        return labels.errorEmailInUse;
      case "INVALID_CREDENTIALS":
        return labels.errorInvalidCredentials;
      case "AUTH_NOT_CONFIGURED":
        return labels.errorAuthNotConfigured;
      case "RATE_LIMITED":
        return labels.errorRateLimited;
    }
  }
  return labels.unavailable;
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
        style={{ outlineColor: "#010736" }}
        className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
        {...props}
      />
    </div>
  );
}
