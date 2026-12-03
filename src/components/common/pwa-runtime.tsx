"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const noSubscription = () => () => {};

const subscribeOnline = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const subscribeStandalone = (callback: () => void) => {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};

export function PwaRuntime() {
  const t = useTranslations("pwa");
  const offline = useSyncExternalStore(
    subscribeOnline,
    () => !navigator.onLine,
    () => false,
  );
  const isIos = useSyncExternalStore(
    noSubscription,
    () => /iPad|iPhone|iPod/.test(navigator.userAgent),
    () => false,
  );
  const standalone = useSyncExternalStore(
    subscribeStandalone,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator &&
        Boolean(
          (navigator as Navigator & { standalone?: boolean }).standalone,
        )),
    () => false,
  );
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(
    null,
  );

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }

    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    return () =>
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  if (!offline && (standalone || (!installEvent && !isIos))) return null;

  return (
    <aside className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 md:px-6 lg:px-8">
      {offline ? (
        <p role="status" className="text-small text-destructive">
          {t("offline")}
        </p>
      ) : null}
      {!standalone && installEvent ? (
        <button
          type="button"
          onClick={install}
          className="min-h-11 rounded-xl border border-primary/20 bg-secondary px-4 text-small font-semibold text-primary"
        >
          {t("install")}
        </button>
      ) : null}
      {!standalone && isIos && !installEvent ? (
        <p className="text-xs text-muted-foreground">{t("iosInstall")}</p>
      ) : null}
    </aside>
  );
}
