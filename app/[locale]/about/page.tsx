import { getTranslations, setRequestLocale } from "next-intl/server";
export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
      <h1 className="mt-2 text-display font-bold">{t("aboutTitle")}</h1>
      <p className="mt-6 text-body-lg text-muted-foreground">
        {t("aboutText")}
      </p>
      <p className="mt-6 rounded-2xl border border-border bg-card p-5 text-small text-muted-foreground">
        {t("disclaimer")}
      </p>
    </article>
  );
}
