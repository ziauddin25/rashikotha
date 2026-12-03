import { getTranslations, setRequestLocale } from "next-intl/server";
import { DreamDetail } from "@/src/components/content/content-browser";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";

export const instant = false;

export default async function DreamDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const appLocale = locale as AppLocale;
  const t = await getTranslations("dreams");

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/dreams"
        locale={appLocale}
        className="text-small font-semibold text-primary underline-offset-4 hover:underline"
      >
        ← {t("back")}
      </Link>
      <header className="mt-6 max-w-3xl">
        <p className="text-small font-semibold uppercase tracking-wide text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 text-display font-bold">{t("detailTitle")}</h1>
      </header>
      <DreamDetail
        slug={slug}
        locale={appLocale}
        labels={{
          loading: t("loading"),
          error: t("error"),
        }}
      />
      <p className="mt-6 text-small text-muted-foreground">{t("disclaimer")}</p>
    </article>
  );
}
