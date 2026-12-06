import { getTranslations, setRequestLocale } from "next-intl/server";
import { CompatibilityForm } from "@/src/components/astrology/compatibility-form";
import type { AppLocale } from "@/src/lib/i18n-format";

export default async function CompatibilityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("compatibility");

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 text-center">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <CompatibilityForm
        locale={locale as AppLocale}
        labels={{
          signA: t("signA"),
          signB: t("signB"),
          compare: t("compare"),
          loading: t("loading"),
          result: t("result"),
          categories: {
            love: t("love"),
            friendship: t("friendship"),
            work: t("work"),
          },
          unavailable: t("unavailable"),
        }}
      />
      <p className="mt-8 text-xs text-muted-foreground">{t("disclaimer")}</p>
    </article>
  );
}
