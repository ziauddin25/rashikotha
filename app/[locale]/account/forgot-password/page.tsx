import { getTranslations, setRequestLocale } from "next-intl/server";
import { ForgotPasswordForm } from "@/src/components/account/forgot-password-form";
import { Badge } from "@/src/components/ui/badge";
import type { AppLocale } from "@/src/lib/i18n-format";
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
    path: "/account/forgot-password",
    namespace: "accountRecovery",
    titleKey: "forgotTitle",
    descriptionKey: "forgotDescription",
    noindex: true,
  });
}

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("accountRecovery");

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("forgotEyebrow")}</Badge>
        <h1 className="mt-2 text-display font-bold">{t("forgotTitle")}</h1>
        <p className="mt-3 text-body-lg text-muted-foreground">
          {t("forgotDescription")}
        </p>
      </header>
      <ForgotPasswordForm
        locale={locale as AppLocale}
        labels={{
          email: t("email"),
          submit: t("forgotSubmit"),
          submitting: t("submitting"),
          sent: t("forgotSent"),
          backToAccount: t("backToAccount"),
          unavailable: t("unavailable"),
        }}
      />
    </article>
  );
}
