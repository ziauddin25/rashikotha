import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { LuckyGrid } from "@/src/components/horoscope/lucky-grid";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";
import { translatedPageMetadata } from "@/src/lib/seo";

const localeTags: Record<AppLocale, string> = {
  bn: "bn-BD",
  en: "en-US",
  hi: "hi-IN",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/lucky",
    namespace: "lucky",
    descriptionKey: "subtitle",
  });
}

export default async function LuckyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connection();

  const appLocale = locale as AppLocale;
  const t = await getTranslations("lucky");
  const daily = await getTranslations("daily");
  const footer = await getTranslations("footer");
  const nav = await getTranslations("nav");

  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const dateLabel = new Intl.DateTimeFormat(localeTags[appLocale], {
    timeZone: "Asia/Dhaka",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${todayKey}T12:00:00.000Z`));

  const timeSlots = t.raw("timeSlots") as string[];
  const gemNames = daily.raw("gemNames") as Record<string, string>;

  const exploreLinks = [
    { href: "/zodiac", label: nav("zodiac") },
    { href: "/moon", label: footer("moon") },
    { href: "/planets", label: footer("planets") },
    { href: "/glossary", label: footer("glossary") },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-14">
      <header className="text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-4 text-5xl font-bold">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-body-lg text-muted-foreground">
          {t("subtitle")}
        </p>
        <p className="mt-3 text-small font-medium text-primary">{dateLabel}</p>
      </header>

      <section className="py-8" aria-labelledby="lucky-grid-title">
        <h2 id="lucky-grid-title" className="text-center text-3xl" style={{marginBottom: '35px'}}>
          {t("gridTitle")}
        </h2>
        <LuckyGrid
          locale={appLocale}
          labels={{
            loading: t("loading"),
            unavailable: t("unavailable"),
            number: t("number"),
            color: t("color"),
            time: t("time"),
            gem: t("gem"),
            viewDaily: t("viewDaily"),
            timeSlots,
            gemNames,
          }}
        />
      </section>

      <section className="mx-auto py-8 max-w-3xl text-center" aria-labelledby="lucky-why">
        <h2 id="lucky-why" className="text-3xl">
          {t("whyTitle")}
        </h2>
        <div className="mt-4 space-y-4 text-body-lg text-muted-foreground">
          <p>{t("whyP1")}</p>
          <p>{t("whyP2")}</p>
        </div>
      </section>

      <section className="py-6" aria-labelledby="lucky-explore">
        <div className="max-w-3xl m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2 className="text-center text-3xl tracking-tight text-[var(--ink)]">
            {t("exploreTitle")}
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {exploreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                locale={appLocale}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-small font-semibold text-primary-foreground transition-colors"
                style={{background:'#010736'}}
              >
                {link.label}{" "} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
