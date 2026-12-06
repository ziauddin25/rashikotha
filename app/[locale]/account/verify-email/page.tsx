import { getTranslations, setRequestLocale } from "next-intl/server";
import { VerifyEmailPanel } from "@/src/components/account/verify-email-panel";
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
    path: "/account/verify-email",
    namespace: "accountRecovery",
    titleKey: "verifyTitle",
    descriptionKey: "verifyTitle",
    noindex: true,
  });
}

export default async function VerifyEmailPage({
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
        <Badge variant="gold">{t("verifyEyebrow")}</Badge>
        <h1 className="mt-2 text-display font-bold">{t("verifyTitle")}</h1>
      </header>
      <VerifyEmailPanel
        locale={locale as AppLocale}
        token={value}
        labels={{
          verifying: t("verifying"),
          success: t("verifySuccess"),
          emailChanged: t("emailChanged"),
          invalidToken: t("invalidToken"),
          unavailable: t("unavailable"),
          backToAccount: t("backToAccount"),
        }}
      />
    </article>
  );
}
