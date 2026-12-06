import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountPanel } from "@/src/components/account/account-panel";
import type { AppLocale } from "@/src/lib/i18n-format";
import { Badge } from "@/src/components/ui/badge";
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
    path: "/account",
    namespace: "account",
    noindex: true,
  });
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-3 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <AccountPanel
        locale={locale as AppLocale}
        labels={{
          name: t("name"),
          email: t("email"),
          password: t("password"),
          confirmPassword: t("confirmPassword"),
          passwordMismatch: t("passwordMismatch"),
          register: t("register"),
          login: t("login"),
          switchToLogin: t("switchToLogin"),
          switchToRegister: t("switchToRegister"),
          loading: t("loading"),
          unavailable: t("unavailable"),
          errorEmailInUse: t("errorEmailInUse"),
          errorInvalidCredentials: t("errorInvalidCredentials"),
          errorAuthNotConfigured: t("errorAuthNotConfigured"),
          errorRateLimited: t("errorRateLimited"),
          signedIn: t("signedIn"),
          verifyEmailTitle: t("verifyEmailTitle"),
          verifyEmailBody: t("verifyEmailBody"),
          resendVerification: t("resendVerification"),
          resendingVerification: t("resendingVerification"),
          verificationSent: t("verificationSent"),
          verificationNotSent: t("verificationNotSent"),
          emailVerified: t("emailVerified"),
          forgotPassword: t("forgotPassword"),
          signOut: t("signOut"),
          createKey: t("createKey"),
          apiKeys: t("apiKeys"),
          loadingKeys: t("loadingKeys"),
          noKeys: t("noKeys"),
          keyLabel: t("keyLabel"),
          usage: t("usage"),
          created: t("created"),
          revokeKey: t("revokeKey"),
          revokePrompt: t("revokePrompt"),
          revoke: t("revoke"),
          keyCreated: t("keyCreated"),
          copyKey: t("copyKey"),
          copied: t("copied"),
          deleteAccount: t("deleteAccount"),
          confirmDelete: t("confirmDelete"),
          deleteConfirmInput: t("deleteConfirmInput"),
          delete: t("delete"),
          cancel: t("cancel"),
          apiLink: t("apiLink"),
          notifications: {
            title: t("notificationsTitle"),
            description: t("notificationsDescription"),
            deliveryNotice: t("notificationsDeliveryNotice"),
            email: t("notificationEmail"),
            subscribe: t("notificationSubscribe"),
            subscribing: t("notificationSaving"),
            subscribed: t("notificationSaved"),
            unsubscribe: t("notificationUnsubscribe"),
            noSubscriptions: t("notificationNone"),
            loading: t("notificationLoading"),
            unavailable: t("notificationUnavailable"),
          },
        }}
      />
    </article>
  );
}
