import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { CompatibilityForm } from "@/src/components/astrology/compatibility-form";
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
    path: "/compatibility",
    namespace: "compatibility",
  });
}

export default async function CompatibilityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("compatibility");
  const appLocale = locale as AppLocale;

  const exploreLinks = [
    { href: "/zodiac", label: t("linkZodiac") },
    { href: "/glossary", label: t("linkGlossary") },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-12">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        {/* <p className="text-small font-semibold" style={{color:'lab(86.4156% 6.13147 78.3961)'}}>{t("eyebrow")}</p> */}
        <h1 className="mt-2 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <CompatibilityForm
        locale={appLocale}
        labels={{
          signA: t("signA"),
          signB: t("signB"),
          compare: t("compare"),
          loading: t("loading"),
          result: t("result"),
          categories: {
            love: t("love"),
            friendship: t("friendship"),
            work: t("work"),
          },
          unavailable: t("unavailable"),
        }}
      />
      {/* <p className="mt-8 text-xs text-muted-foreground">{t("disclaimer")}</p> */}

      <section className="mx-auto py-8 max-w-3xl">
        <h2 className="text-3xl text-center tracking-tight text-foreground sm:text-3xl">
          {t("aboutTitle")}
        </h2>
        <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-muted-foreground sm:text-base">
          <p>{t("aboutP1")}</p>
          <p>{t("aboutP2")}</p>
        </div>
      </section>

      <section className="">
        <div className="max-w-3xl m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2 className="text-center text-3xl tracking-tight text-foreground sm:mb-6">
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
