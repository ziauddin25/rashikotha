import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/src/i18n/navigation";
import { Badge } from "@/src/components/ui/badge";
import { zodiacSigns } from "@/src/constants/signs";
import { translatedPageMetadata } from "@/src/lib/seo";

const ELEMENTS = [
  { key: "fire", signs: ["aries", "leo", "sagittarius"] },
  { key: "earth", signs: ["taurus", "virgo", "capricorn"] },
  { key: "air", signs: ["gemini", "libra", "aquarius"] },
  { key: "water", signs: ["cancer", "scorpio", "pisces"] },
] as const;

const RULERS = [
  { planet: "mars", signs: ["aries", "scorpio"] },
  { planet: "venus", signs: ["taurus", "libra"] },
  { planet: "mercury", signs: ["gemini", "virgo"] },
  { planet: "moon", signs: ["cancer"] },
  { planet: "sun", signs: ["leo"] },
  { planet: "jupiter", signs: ["sagittarius"] },
  { planet: "saturn", signs: ["capricorn"] },
  { planet: "uranus", signs: ["aquarius"] },
  { planet: "neptune", signs: ["pisces"] },
] as const;

const TYPES = ["western", "indian", "chinese"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/about",
    namespace: "about",
    descriptionKey: "subtitle",
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");

  const signName = (slug: string) => {
    const sign = zodiacSigns.find((item) => item.slug === slug);
    if (!sign) return slug;
    return locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en;
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-3 text-display font-bold">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-[60ch] text-body-lg text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">{t("whatTitle")}</h2>
        <p className="mt-4 text-body-lg text-muted-foreground">{t("whatP1")}</p>
        <p className="mt-4 text-body-lg text-muted-foreground">{t("whatP2")}</p>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">
          {t("historyTitle")}
        </h2>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("historyP1")}
        </p>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("historyP2")}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">
          {t("zodiacTitle")}
        </h2>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("zodiacIntro")}
        </p>
        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {zodiacSigns.map((sign) => (
            <li key={sign.slug}>
              <Link
                href={`/zodiac/${sign.slug}`}
                locale={locale}
                className="flex flex-col items-center rounded-xl border border-border/80 bg-card px-2 py-3 text-center transition-colors hover:border-primary/30"
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  {sign.symbol}
                </span>
                <span className="mt-1.5 text-small font-semibold">
                  {signName(sign.slug)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">
          {t("elementsTitle")}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {ELEMENTS.map((element) => (
            <div
              key={element.key}
              className="rounded-2xl border border-border/80 bg-card p-5"
            >
              <h3 className="font-semibold">
                {t(`elements.${element.key}.name`)}
              </h3>
              <p className="mt-1 text-small text-muted-foreground">
                {element.signs.map(signName).join(", ")}
              </p>
              <p className="mt-3 text-small leading-6 text-muted-foreground">
                {t(`elements.${element.key}.text`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">
          {t("rulersTitle")}
        </h2>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("rulersIntro")}
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-border/80">
          <table className="w-full text-small">
            <thead>
              <tr className="bg-secondary/60 text-left">
                <th className="px-4 py-3 font-semibold">{t("planet")}</th>
                <th className="px-4 py-3 font-semibold">{t("rulerSigns")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {RULERS.map((row) => (
                <tr key={row.planet}>
                  <td className="px-4 py-3 font-semibold">
                    {t(`planets.${row.planet}`)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.signs.map(signName).join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">{t("howTitle")}</h2>
        <p className="mt-4 text-body-lg text-muted-foreground">{t("howP1")}</p>
        <p className="mt-4 text-body-lg text-muted-foreground">{t("howP2")}</p>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">{t("typesTitle")}</h2>
        <div className="mt-6 space-y-4">
          {TYPES.map((type) => (
            <div
              key={type}
              className="rounded-2xl border border-border/80 bg-card p-5"
            >
              <h3 className="font-semibold">{t(`types.${type}.title`)}</h3>
              <p className="mt-2 text-small leading-6 text-muted-foreground">
                {t(`types.${type}.text`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 text-center font-semibold">
          {t("editorialTitle")}
        </h2>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("editorialP1")}
        </p>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("editorialP2")}
        </p>
      </section>

      <section className="mt-10 rounded-2xl border border-border bg-card p-6 text-center md:p-8">
        <h2 className="text-h2 text-center font-semibold">{t("ctaTitle")}</h2>
        <p className="mx-auto mt-3 max-w-[60ch] text-body-lg text-muted-foreground">
          {t("ctaText")}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            locale={locale}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-small font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("ctaRashifal")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/zodiac"
            locale={locale}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-small font-semibold transition-colors hover:border-primary/30"
          >
            {t("ctaZodiac")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/faq"
            locale={locale}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-small font-semibold transition-colors hover:border-primary/30"
          >
            {t("ctaFaq")}
          </Link>
        </div>
      </section>
    </article>
  );
}
