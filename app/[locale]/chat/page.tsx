import { getTranslations, setRequestLocale } from "next-intl/server";
import { JyotishiChat } from "@/src/components/chat/jyotishi-chat";
import type { AppLocale } from "@/src/lib/i18n-format";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("chat");

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">{t("eyebrow")}</p>
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <JyotishiChat
        locale={locale as AppLocale}
        labels={{
          loading: t("loading"),
          unavailable: t("unavailable"),
          signIn: t("signIn"),
          signInLink: t("signInLink"),
          placeholder: t("placeholder"),
          send: t("send"),
          sending: t("sending"),
          disclaimer: t("disclaimer"),
          emptyTitle: t("emptyTitle"),
          emptyBody: t("emptyBody"),
          you: t("you"),
          jyotishi: t("jyotishi"),
        }}
      />
    </article>
  );
}
