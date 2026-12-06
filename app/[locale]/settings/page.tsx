import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProfileSettings } from "@/src/components/account/profile-settings";
import type { AppLocale } from "@/src/lib/i18n-format";
import { Badge } from "@/src/components/ui/badge";

export default async function ProfileSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("profileSettings");

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-3 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <ProfileSettings
        locale={locale as AppLocale}
        labels={{
          loading: t("loading"),
          signInRequired: t("signInRequired"),
          signInLink: t("signInLink"),
          unavailable: t("unavailable"),
          name: t("name"),
          nameHint: t("nameHint"),
          email: t("email"),
          language: t("language"),
          languageBangla: t("languageBangla"),
          languageEnglish: t("languageEnglish"),
          languageHindi: t("languageHindi"),
          save: t("save"),
          saving: t("saving"),
          saved: t("saved"),
        }}
      />
    </article>
  );
}
