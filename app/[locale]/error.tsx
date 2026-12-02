"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-6xl place-items-center px-4 text-center">
      <div>
        <h1 className="text-h1 font-bold">{t("title")}</h1>
        <p className="mt-3 text-body text-muted-foreground">{t("body")}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground"
        >
          {t("retry")}
        </button>
      </div>
    </div>
  );
}
