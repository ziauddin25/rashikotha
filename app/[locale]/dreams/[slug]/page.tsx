import { getTranslations, setRequestLocale } from "next-intl/server";
import { Locale } from "@prisma/client";
import { DreamDetail } from "@/src/components/content/content-browser";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";
import { db } from "@/src/lib/db";
import { makeStaticMetadata } from "@/src/lib/seo";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!["bn", "en", "hi"].includes(locale)) return {};
  const appLocale = locale as AppLocale;
  const dream = await db.dream.findUnique({
    where: { slug },
    include: { translations: { where: { locale: appLocale as Locale } } },
  });
  const translation = dream?.translations[0];
  if (!dream || !translation) return {};
  return makeStaticMetadata({
    locale: appLocale,
    path: `/dreams/${slug}`,
    title: translation.title,
    description: translation.meaning.slice(0, 160),
  });
}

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
