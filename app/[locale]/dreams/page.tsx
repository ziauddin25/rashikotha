import { getTranslations, setRequestLocale } from "next-intl/server";
import { DreamSearch } from "@/src/components/content/content-browser";
import type { AppLocale } from "@/src/lib/i18n-format";

export default async function DreamsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const appLocale = locale as AppLocale;
  const t = await getTranslations("dreams");

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-small font-semibold uppercase tracking-wide text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <div className="mt-8">
        <DreamSearch
          locale={appLocale}
          labels={{
            search: t("search"),
            submit: t("submit"),
            loading: t("loading"),
            error: t("error"),
            empty: t("empty"),
            readMore: t("readMore"),
          }}
        />
      </div>
    </article>
  );
}
