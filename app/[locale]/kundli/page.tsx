import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { KundliForm } from "@/src/components/astrology/kundli-form";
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
    path: "/kundli",
    namespace: "kundli",
  });
}

export default async function KundliPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("kundli");
  const appLocale = locale as AppLocale;

  const exploreLinks = [
    // { href: "/zodiac", label: t("linkZodiac") },
    // { href: "/moon", label: t("linkMoon") },
    { href: "/planets", label: t("linkPlanets") },
    { href: "/panjika", label: t("linkPanjika") },
    { href: "/chat", label: t("chatGlossary") },
  ];

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6">
      <header className="mb-8 text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-2 text-5xl font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <KundliForm
        locale={appLocale}
        labels={{
          dob: t("dob"),
          tob: t("tob"),
          latitude: t("latitude"),
          longitude: t("longitude"),
          timezone: t("timezone"),
          location: t("location"),
          searching: t("searching"),
          placeUnavailable: t("placeUnavailable"),
          coordinatesHint: t("coordinatesHint"),
          placeAttribution: t("placeAttribution"),
          calculate: t("calculate"),
          loading: t("loading"),
          privacy: t("privacy"),
          unavailable: t("unavailable"),
          ascendant: t("ascendant"),
          moonSign: t("moonSign"),
          tithi: t("tithi"),
          nakshatra: t("nakshatra"),
          planets: t("planets"),
          planet: t("planet"),
          sign: t("sign"),
          house: t("house"),
          chart: t("chart"),
          interpretation: t("interpretation"),
          ascendantMeaning: t("ascendantMeaning"),
          ascendantDescription: t("ascendantDescription"),
          moonMeaning: t("moonMeaning"),
          moonDescription: t("moonDescription"),
          planetNames: {
            Sun: t("sun"),
            Moon: t("moon"),
            Mercury: t("mercury"),
            Venus: t("venus"),
            Mars: t("mars"),
            Jupiter: t("jupiter"),
            Saturn: t("saturn"),
            Rahu: t("rahu"),
            Ketu: t("ketu"),
          },
        }}
      />

      <section className="mx-auto py-8">
        <h2 className="text-3xl text-center tracking-tight text-foreground sm:text-3xl">
          {t("aboutTitle")}
        </h2>
        <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-muted-foreground sm:text-base">
          <p>{t("aboutP1")}</p>
          <p>{t("aboutP2")}</p>
        </div>
      </section>

      <section className="" aria-labelledby="kundli-explore">
        <div className="m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2
            id="kundli-explore"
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
