import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { JyotishiChat } from "@/src/components/chat/jyotishi-chat";
import { Link } from "@/src/i18n/navigation";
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
    path: "/chat",
    namespace: "chat",
  });
}

export default async function ChatPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("chat");
  const appLocale = locale as AppLocale;

  const exploreLinks = [
    { href: "/kundli", label: t("linkKundli") },
    { href: "/moon", label: t("linkMoon") },
    { href: "/planets", label: t("linkPlanets") },
    { href: "/zodiac", label: t("linkZodiac") },
    { href: "/glossary", label: t("linkGlossary") },
  ];

  return (
    <article className="mx-auto max-w-4xl px-4 py-12">
      <header className="text-center mb-8">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-2 text-5xl font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <JyotishiChat
        locale={appLocale}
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

      <section className="py-10">
        <h2 className="text-3xl text-center tracking-tight text-foreground sm:text-3xl">
          {t("aboutTitle")}
        </h2>
        <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-muted-foreground sm:text-base">
          <p>{t("aboutP1")}</p>
          <p>{t("aboutP2")}</p>
        </div>
      </section>

      <section className="py-6" aria-labelledby="chat-explore">
        <div className="m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2
            id="chat-explore"
            className="text-center text-3xl tracking-tight text-foreground"
          >
            {t("exploreTitle")}
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {exploreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                locale={appLocale}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-small font-semibold text-primary-foreground transition-colors"
                style={{ background: "#010736" }}
              >
                {link.label} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
