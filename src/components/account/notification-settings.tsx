"use client";

import { z } from "zod";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";
import { getApi, postApi, requestApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const subscriptionSchema = z.object({
  id: z.string(),
  type: z.enum(["email", "push"]),
  email: z.string().nullable(),
  endpoint: z.string().nullable(),
});
const subscriptionsSchema = z.object({
  subscriptions: z.array(subscriptionSchema),
});
const createdSubscriptionSchema = z.object({
  subscription: subscriptionSchema,
});
const unsubscribedSchema = z.object({ unsubscribed: z.literal(true) });

type Subscription = z.output<typeof subscriptionSchema>;
const noSubscription = () => () => {};

function encodeApplicationKey(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export function NotificationSettings({
  locale,
  email: accountEmail,
  labels,
}: {
  locale: AppLocale;
  email: string;
  labels: {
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
    pushTitle: string;
    pushDescription: string;
    pushEnable: string;
    pushActive: string;
  };
}) {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [email, setEmail] = useState(accountEmail);
  const [loading, setLoading] = useState(true);
  const [subscriptionsUnavailable, setSubscriptionsUnavailable] =
    useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const pushSupported = useSyncExternalStore(
    noSubscription,
    () =>
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window &&
      Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
    () => false,
  );
  const pushActive = subscriptions.some(
    (subscription) => subscription.type === "push",
  );

  useEffect(() => {
    const controller = new AbortController();
    getApi(
      "/api/v1/account/subscriptions",
      subscriptionsSchema,
      locale,
      controller.signal,
    )
      .then(({ subscriptions: activeSubscriptions }) => {
        setSubscriptions(activeSubscriptions);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSubscriptionsUnavailable(true);
          setError(labels.unavailable);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [labels.unavailable, locale]);

  async function handleSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const { subscription } = await postApi(
        "/api/v1/account/subscriptions",
        createdSubscriptionSchema,
        locale,
        { type: "email", email },
      );
      setSubscriptionsUnavailable(false);
      setSubscriptions((current) => [
        subscription,
        ...current.filter((item) => item.id !== subscription.id),
      ]);
      setEmail(subscription.email ?? accountEmail);
      setSaved(true);
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  async function handleUnsubscribe(id: string) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const current = subscriptions.find(
        (subscription) => subscription.id === id,
      );
      await requestApi(
        `/api/v1/account/subscriptions/${encodeURIComponent(id)}`,
        unsubscribedSchema,
        locale,
        { method: "DELETE" },
      );
      if (current?.type === "push" && current.endpoint) {
        try {
          const registration =
            await navigator.serviceWorker.getRegistration("/notifications/");
          const browserSubscription =
            await registration?.pushManager.getSubscription();
          if (browserSubscription?.endpoint === current.endpoint) {
            await browserSubscription.unsubscribe();
          }
        } catch {
          // The server subscription is already disabled.
        }
      }
      setSubscriptionsUnavailable(false);
      setSubscriptions((current) =>
        current.filter((subscription) => subscription.id !== id),
      );
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  async function handleEnablePush() {
    setBusy(true);
    setError(null);
    try {
      if (!pushSupported) throw new Error(labels.unavailable);
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error(labels.unavailable);
      const registration = await navigator.serviceWorker.register(
        "/notification-sw.js",
        { scope: "/notifications/" },
      );
      const existingSubscription =
        await registration.pushManager.getSubscription();
      const browserSubscription =
        existingSubscription ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: encodeApplicationKey(
            process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
          ),
        }));
      const payload = browserSubscription.toJSON();
      if (!payload.keys?.p256dh || !payload.keys.auth) {
        throw new Error(labels.unavailable);
      }
      const { subscription } = await postApi(
        "/api/v1/account/subscriptions",
        createdSubscriptionSchema,
        locale,
        {
          type: "push",
          endpoint: browserSubscription.endpoint,
          p256dh: payload.keys.p256dh,
          auth: payload.keys.auth,
        },
      );
      setSubscriptions((current) => [
        subscription,
        ...current.filter((item) => item.id !== subscription.id),
      ]);
    } catch {
      setError(labels.unavailable);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-7 border-t border-border pt-6">
      <h3 className="text-h3 font-semibold">{labels.title}</h3>
      <p className="mt-2 text-small text-muted-foreground">
        {labels.description}
      </p>
      <p className="mt-3 rounded-xl bg-muted p-3 text-small text-muted-foreground">
        {labels.deliveryNotice}
      </p>

      <form onSubmit={handleSubscribe} className="mt-4">
        <label
          htmlFor="notification-email"
          className="text-small font-semibold"
        >
          {labels.email}
        </label>
        <input
          id="notification-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setSaved(false);
          }}
          required
          maxLength={254}
          autoComplete="email"
          className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
        />
        <button
          type="submit"
          disabled={busy || loading}
          className="mt-3 min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? labels.subscribing : labels.subscribe}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-border p-4">
        <h4 className="text-small font-semibold">{labels.pushTitle}</h4>
        <p className="mt-1 text-xs text-muted-foreground">
          {labels.pushDescription}
        </p>
        {pushActive ? (
          <p role="status" className="mt-3 text-small text-primary">
            {labels.pushActive}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => void handleEnablePush()}
            disabled={busy || !pushSupported}
            className="mt-3 min-h-11 rounded-xl bg-secondary px-4 text-small font-semibold text-primary disabled:opacity-50"
          >
            {labels.pushEnable}
          </button>
        )}
      </div>

      {saved ? (
        <p role="status" className="mt-3 text-small font-medium text-primary">
          {labels.subscribed}
        </p>
      ) : null}
      <ApiFeedback error={error} />

      <div className="mt-5">
        {loading ? (
          <p role="status" className="text-small text-muted-foreground">
            {labels.loading}
          </p>
        ) : subscriptionsUnavailable ? null : subscriptions.length ? (
          <ul className="space-y-3">
            {subscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
              >
                <span
                  className="max-w-[65%] truncate text-small"
                  title={
                    subscription.email ?? subscription.endpoint ?? undefined
                  }
                >
                  {subscription.email ?? labels.pushActive}
                </span>
                <button
                  type="button"
                  onClick={() => void handleUnsubscribe(subscription.id)}
                  disabled={busy}
                  className="min-h-10 rounded-lg border border-border px-3 text-small font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
                >
                  {labels.unsubscribe}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-small text-muted-foreground">
            {labels.noSubscriptions}
          </p>
        )}
      </div>
    </section>
  );
}
