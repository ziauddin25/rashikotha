import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { PanjikaViewer } from "@/src/components/astrology/sky-viewer";
import { Link } from "@/src/i18n/navigation";
import { getDhakaDate, type AppLocale } from "@/src/lib/i18n-format";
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
    path: "/panjika",
    namespace: "panjika",
  });
}

export default async function PanjikaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("panjika");
  const appLocale = locale as AppLocale;
  const labels = {
    date: t("date"),
    loading: t("loading"),
    tithi: t("tithi"),
    nakshatra: t("nakshatra"),
    weekday: t("weekday"),
    sunrise: t("sunrise"),
    sunset: t("sunset"),
    rahuKal: t("rahuKal"),
    unavailable: t("unavailable"),
  };

  const exploreLinks = [
    { href: "/zodiac", label: t("linkZodiac") },
    { href: "/moon", label: t("linkMoon") },
    { href: "/planets", label: t("linkPlanets") },
    { href: "/lucky", label: t("linkLucky") },
    { href: "/glossary", label: t("linkGlossary") },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-2 text-5xl font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-small text-muted-foreground">
            {t("loading")}
          </p>
        }
      >
        <CurrentPanjika locale={appLocale} labels={labels} />
      </Suspense>

      <section className="mx-auto py-10 max-w-3xl">
        <h2 className="text-3xl text-center tracking-tight text-foreground sm:text-3xl">
          {t("aboutTitle")}
        </h2>
        <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-muted-foreground sm:text-base">
          <p>{t("aboutP1")}</p>
          <p>{t("aboutP2")}</p>
        </div>
      </section>

      <section className="" aria-labelledby="panjika-explore">
        <div className="max-w-3xl m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2
            id="panjika-explore"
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

async function CurrentPanjika({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: React.ComponentProps<typeof PanjikaViewer>["labels"];
}) {
  await connection();
  return (
    <PanjikaViewer
      locale={locale}
      initialDate={getDhakaDate()}
      labels={labels}
    />
  );
}
