import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalDocument } from "@/src/components/content/legal-document";

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");

  return (
    <LegalDocument
      title={t("title")}
      introduction={t("introduction")}
      sections={[
        { title: t("accountTitle"), body: t("accountBody") },
        { title: t("serviceTitle"), body: t("serviceBody") },
        { title: t("notificationsTitle"), body: t("notificationsBody") },
        { title: t("retentionTitle"), body: t("retentionBody") },
        { title: t("choicesTitle"), body: t("choicesBody") },
      ]}
    />
  );
}
