import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/src/components/account/reset-password-form";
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
    path: "/account/reset-password",
    namespace: "accountRecovery",
    titleKey: "resetTitle",
    descriptionKey: "resetDescription",
    noindex: true,
  });
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("accountRecovery");
  const { token } = await searchParams;
  const value = Array.isArray(token) ? (token[0] ?? "") : (token ?? "");

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("resetEyebrow")}</Badge>
        <h1 className="mt-2 text-display font-bold">{t("resetTitle")}</h1>
        <p className="mt-3 text-body-lg text-muted-foreground">
          {t("resetDescription")}
        </p>
      </header>
      <ResetPasswordForm
        locale={locale as AppLocale}
        token={value}
        labels={{
          newPassword: t("newPassword"),
          confirmPassword: t("confirmPassword"),
          mismatch: t("mismatch"),
          submit: t("resetSubmit"),
          submitting: t("submitting"),
          success: t("resetSuccess"),
          invalidToken: t("invalidToken"),
          backToAccount: t("backToAccount"),
          unavailable: t("unavailable"),
        }}
      />
    </article>
  );
}
