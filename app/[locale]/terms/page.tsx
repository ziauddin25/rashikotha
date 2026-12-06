import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalDocument } from "@/src/components/content/legal-document";
import { translatedPageMetadata } from "@/src/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/terms",
    namespace: "terms",
    descriptionKey: "introduction",
  });
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("terms");

  return (
    <LegalDocument
      title={t("title")}
      introduction={t("introduction")}
      sections={[
        { title: t("serviceTitle"), body: t("serviceBody") },
        { title: t("responsibilityTitle"), body: t("responsibilityBody") },
        { title: t("accountsTitle"), body: t("accountsBody") },
        { title: t("availabilityTitle"), body: t("availabilityBody") },
        { title: t("changesTitle"), body: t("changesBody") },
      ]}
    />
  );
}
