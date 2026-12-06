import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  MoonStar,
  Star,
  Telescope,
} from "lucide-react";
import { SignCard } from "@/src/components/horoscope/sign-card";
import { CurrentDate } from "@/src/components/home/current-date";
import { LuckyHighlights } from "@/src/components/horoscope/lucky-highlights";
import { zodiacSigns } from "@/src/constants/signs";
import { getDhakaDate, type AppLocale } from "@/src/lib/i18n-format";
import { getTodayHoroscopes } from "@/src/lib/api/public";
import { translatedPageMetadata } from "@/src/lib/seo";
import { Link } from "@/src/i18n/navigation";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/",
    namespace: "home",
    descriptionKey: "subtitle",
  });
}

const SIGN_COLORS: Record<string, { bg: string; glyph: string }> = {
  aries: { bg: "#f5d4cc", glyph: "#c95a4b" },
  taurus: { bg: "#dce5d0", glyph: "#79935a" },
  gemini: { bg: "#f5e9c8", glyph: "#c9a13a" },
  cancer: { bg: "#dde6ec", glyph: "#7a93a8" },
  leo: { bg: "#f5e0c0", glyph: "#c98a3a" },
  virgo: { bg: "#e0e3d0", glyph: "#7a8559" },
  libra: { bg: "#f0d8df", glyph: "#c47a8e" },
  scorpio: { bg: "#e5cccd", glyph: "#9a4a55" },
  sagittarius: { bg: "#dfd2e3", glyph: "#866ba0" },
  capricorn: { bg: "#d4dac8", glyph: "#5e6e4d" },
  aquarius: { bg: "#d2e0e5", glyph: "#5b8590" },
  pisces: { bg: "#d6e3dc", glyph: "#5d8c79" },
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const nav = await getTranslations("nav");
  await connection();
  const today = getDhakaDate();

  let dailyHoroscopes: Awaited<ReturnType<typeof getTodayHoroscopes>> = [];
  try {
    dailyHoroscopes = await getTodayHoroscopes(appLocale, today);
  } catch {
    // Keep the sign directory available while today's content is being published.
  }
  const summaries = new Map(
    dailyHoroscopes.map((horoscope) => [
      horoscope.sign.slug,
      horoscope.summary,
    ]),
  );

  const tools = [
    { key: "compatibility", href: "/compatibility", icon: HeartHandshake },
    { key: "panjika", href: "/panjika", icon: MoonStar },
    { key: "moon", href: "/moon", icon: Telescope },
    { key: "kundli", href: "/kundli", icon: BookOpen },
    { key: "dreams", href: "/dreams", icon: BookOpen },
    { key: "glossary", href: "/glossary", icon: Telescope },
  ] as const;

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(139,92,246,0.18),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(91,47,160,0.16)_1px,transparent_0)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_72%)]"
        />
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:pt-20 md:pb-24 lg:px-8">
          <CurrentDate locale={appLocale} />

          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.02em] text-foreground">
              {t("title")}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-body-lg leading-relaxed text-muted-foreground md:text-xl">
              {t("subtitle")}
            </p>
            <div
              aria-hidden="true"
              className="mt-8 flex items-center justify-center gap-3 text-amber-500"
            >
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400/70" />
              <Star className="size-4 fill-amber-400/70" />
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400/70" />
            </div>
          </div>

          <nav
            aria-label={t("chooseSign")}
            className="mx-auto mt-8 grid max-w-5xl grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6"
          >
            {zodiacSigns.map((sign) => {
              const name =
                appLocale === "bn"
                  ? sign.bn
                  : appLocale === "hi"
                    ? sign.hi
                    : sign.en;
              const dates =
                appLocale === "bn"
                  ? sign.dates
                  : appLocale === "hi"
                    ? sign.datesHi
                    : sign.datesEn;
              const colors = SIGN_COLORS[sign.slug] ?? {
                bg: "#eee9f8",
                glyph: "#5b2fa0",
              };
              return (
                <Link
                  key={sign.slug}
                  href={`/daily/${sign.slug}`}
                  locale={appLocale}
                  className="group flex flex-col items-center rounded-xl p-3 text-center transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-4"
                >
                  <span
                    className="mb-2 grid size-14 place-items-center rounded-full transition-transform group-hover:scale-105 sm:size-16"
                    style={{ backgroundColor: colors.bg }}
                    aria-hidden="true"
                  >
                    <span
                      className="text-3xl leading-none sm:text-4xl"
                      style={{ color: colors.glyph }}
                    >
                      {sign.symbol}
                    </span>
                  </span>
                  <span className="text-sm font-medium tracking-tight text-foreground sm:text-[15px]">
                    {name}
                  </span>
                  <span className="mt-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                    {dates}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16 lg:px-8">
        <section aria-labelledby="today-signs">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="today-signs" className="text-h2 font-semibold">
              {t("dailyDetailsTitle")}
            </h2>
            <Link
              href="/zodiac"
              locale={appLocale}
              className="inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
            >
              {nav("zodiac")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {zodiacSigns.map((sign) => {
              const name =
                appLocale === "bn"
                  ? sign.bn
                  : appLocale === "hi"
                    ? sign.hi
                    : sign.en;
              const dates =
                appLocale === "bn"
                  ? sign.dates
                  : appLocale === "hi"
                    ? sign.datesHi
                    : sign.datesEn;
              return (
                <SignCard
                  key={sign.slug}
                  sign={sign}
                  locale={appLocale}
                  name={name}
                  dates={dates}
                  summary={summaries.get(sign.slug)}
                  labels={{
                    showFull: t("showFull"),
                    unavailable: t("previewUnavailable"),
                  }}
                />
              );
            })}
          </div>
        </section>

        <section className="mt-12 grid gap-5 md:grid-cols-[1fr_320px]">
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-card md:p-6">
            <h2 className="text-h2 font-semibold">{t("toolsTitle")}</h2>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.key}
                    href={tool.href}
                    locale={appLocale}
                    className="group flex min-h-24 items-center gap-3 rounded-xl border border-border/80 bg-background/40 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:bg-secondary/70"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-full border border-primary/10 bg-secondary text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-small font-semibold">
                      {t(
                        tool.key as
                          | "compatibility"
                          | "panjika"
                          | "moon"
                          | "kundli"
                          | "dreams"
                          | "glossary",
                      )}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <aside className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-h3 font-semibold">{t("luckyTitle")}</h2>
            <LuckyHighlights
              locale={appLocale}
              labels={{
                loading: t("luckyLoading"),
                unavailable: t("luckyUnavailable"),
              }}
              limit={7}
            />
            <Link
              href="/lucky"
              locale={appLocale}
              className="mt-3 inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
            >
              {t("allLuckyDetails")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </aside>
        </section>

        <section className="mt-12 text-center" aria-labelledby="home-about">
          <h2 id="home-about" className="text-h2 font-semibold">
            {t("aboutTitle")}
          </h2>
          <div className="mx-auto mt-4 max-w-[72ch] space-y-4 text-body-lg text-muted-foreground">
            <p>{t("aboutIntro")}</p>
            <p>{t("aboutSigns")}</p>
            <p>{t("aboutPeriods")}</p>
            <p>{t("aboutBenefits")}</p>
            <p>{t("aboutFindingSign")}</p>
            <p>{t("aboutClosing")}</p>
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-3xl" aria-labelledby="home-faq">
          <h2 id="home-faq" className="text-h2 font-semibold text-center">
            {t("faqTitle")}
          </h2>
          <div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card px-5">
            {[1, 2, 3].map((number) => (
              <details key={number} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold marker:hidden">
                  {t(
                    `faq${number}Question` as
                      "faq1Question" | "faq2Question" | "faq3Question",
                  )}
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-primary"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-[72ch] text-small leading-6 text-muted-foreground">
                  {t(
                    `faq${number}Answer` as
                      "faq1Answer" | "faq2Answer" | "faq3Answer",
                  )}
                </p>
              </details>
            ))}
          </div>
          {/* <Link
          href="/faq"
          locale={appLocale}
          className="mt-4 inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
        >
          {t("moreQuestions")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link> */}
        </section>
      </main>
    </>
  );
}
