import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { MoonViewer } from "@/src/components/astrology/sky-viewer";
import { getDhakaDate, type AppLocale } from "@/src/lib/i18n-format";

export default async function MoonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("moon");
  const labels = {
    date: t("date"),
    loading: t("loading"),
    sign: t("sign"),
    phase: t("phase"),
    illumination: t("illumination"),
    unavailable: t("unavailable"),
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-small text-muted-foreground">
            {t("loading")}
          </p>
        }
      >
        <CurrentMoon locale={locale as AppLocale} labels={labels} />
      </Suspense>
    </article>
  );
}

async function CurrentMoon({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: React.ComponentProps<typeof MoonViewer>["labels"];
}) {
  await connection();
  return (
    <MoonViewer locale={locale} initialDate={getDhakaDate()} labels={labels} />
  );
}
