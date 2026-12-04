import { getTranslations, setRequestLocale } from "next-intl/server";
import { after, connection } from "next/server";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  HeartHandshake,
  MoonStar,
  Sparkles,
  Telescope,
} from "lucide-react";
import { SignCard } from "@/src/components/horoscope/sign-card";
import { LuckyHighlights } from "@/src/components/horoscope/lucky-highlights";
import { zodiacSigns } from "@/src/constants/signs";
import { ensureDailyCardFiles } from "@/src/lib/daily-cards/generate";
import {
  formatDate,
  getDhakaDate,
  type AppLocale,
} from "@/src/lib/i18n-format";
import { getTodayHoroscopes } from "@/src/lib/api/public";
import { Link } from "@/src/i18n/navigation";

export const instant = false;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();

  const t = await getTranslations("home");
  const nav = await getTranslations("nav");
  const now = new Date();
  const today = getDhakaDate();
  if (!process.env.VERCEL) {
    after(async () => {
      const baseUrl =
        process.env.NEXT_PUBLIC_SITE_URL ??
        `http://127.0.0.1:${process.env.PORT ?? "3000"}`;
      try {
        await ensureDailyCardFiles(today, baseUrl);
      } catch (error) {
        console.error("Daily card image generation failed:", error);
      }
    });
  }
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
    { key: "panjika", href: "/panjika", icon: CalendarDays },
    { key: "moon", href: "/moon", icon: MoonStar },
    { key: "kundli", href: "/kundli", icon: Sparkles },
    { key: "dreams", href: "/dreams", icon: BookOpen },
    { key: "glossary", href: "/glossary", icon: Telescope },
  ] as const;

  return (
    <>
      <section className="hero-gradient relative isolate overflow-hidden text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(circle,currentColor_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] border border-amber-100/20 bg-slate-950/20 px-4 py-6 shadow-[0_24px_70px_-32px_rgba(14,8,36,0.8)] backdrop-blur-sm md:px-8 md:py-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border border-amber-100/10"
            >
              <div className="absolute inset-8 rounded-full border border-white/10" />
              <div className="absolute inset-16 rounded-full border border-amber-100/10" />
            </div>
            <div className="relative">
              <div className="flex items-center justify-between gap-3 text-small">
                <span className="inline-flex items-center gap-2 font-semibold text-amber-100">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Rashikotha
                </span>
                <time
                  dateTime={today}
                  className="inline-flex items-center gap-2 text-white/75"
                >
                  <CalendarDays className="size-4" aria-hidden="true" />
                  {formatDate(now, appLocale)}
                </time>
              </div>

              <div className="mx-auto mt-7 max-w-3xl text-center">
                <h1 className="text-display font-bold leading-[1.15]">
                  {t("todaySigns")}
                </h1>
                <p className="mx-auto mt-3 max-w-2xl text-body-lg text-white/85">
                  {t("bannerPrompt")}
                </p>
              </div>

              <nav
                aria-label={t("chooseSign")}
                className="mx-auto mt-7 grid max-w-5xl grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-6"
              >
                {zodiacSigns.map((sign) => {
                  const name =
                    appLocale === "bn"
                      ? sign.bn
                      : appLocale === "hi"
                        ? sign.hi
                        : sign.en;
                  return (
                    <Link
                      key={sign.slug}
                      href={`/daily/${sign.slug}`}
                      locale={appLocale}
                      className="group flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-2 py-3 text-small font-semibold text-white transition hover:-translate-y-0.5 hover:border-amber-200/60 hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                    >
                      <span
                        aria-hidden="true"
                        className="text-2xl leading-none text-amber-200 transition group-hover:scale-110"
                      >
                        {sign.symbol}
                      </span>
                      <span>{name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14 lg:px-8">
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
              limit={12}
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

        <section className="mt-12 rounded-2xl border border-border bg-card p-6 md:p-8">
          <h2 className="text-h2 font-semibold">{t("aboutTitle")}</h2>
          <p className="mt-4 max-w-[72ch] text-body-lg text-muted-foreground">
            {t("aboutText")}
          </p>
          <p className="mt-3 max-w-[72ch] text-small text-muted-foreground">
            {t("disclaimer")}
          </p>
        </section>

        <section className="mt-12" aria-labelledby="home-faq">
          <h2 id="home-faq" className="text-h2 font-semibold">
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
          <Link
            href="/faq"
            locale={appLocale}
            className="mt-4 inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
          >
            {t("moreQuestions")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
    </>
  );
}
