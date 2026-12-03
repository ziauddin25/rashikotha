import { getTranslations, setRequestLocale } from "next-intl/server";
import { LuckyHighlights } from "@/src/components/horoscope/lucky-highlights";
import type { AppLocale } from "@/src/lib/i18n-format";
export default async function LuckyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8">
        <p className="text-small font-semibold text-primary">
          {t("luckyTitle")}
        </p>
        <h1 className="mt-2 text-display font-bold">{t("luckyTitle")}</h1>
        <p className="mt-4 max-w-2xl text-body-lg text-muted-foreground">
          {t("aboutText")}
        </p>
      </header>
      <section className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <h2 className="text-h2 font-semibold">{t("todaySigns")}</h2>
        <LuckyHighlights
          locale={locale as AppLocale}
          limit={12}
          labels={{
            loading: t("luckyLoading"),
            unavailable: t("luckyUnavailable"),
          }}
        />
      </section>
    </article>
  );
}
