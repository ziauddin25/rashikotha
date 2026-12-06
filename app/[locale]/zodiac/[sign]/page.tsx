import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import {
  ArrowRight,
  CalendarDays,
  Gem,
  Orbit,
  Sparkles,
  Star,
} from "lucide-react";
import { Locale } from "@prisma/client";
import { zodiacSigns } from "@/src/constants/signs";
import { getSign } from "@/src/lib/api/public";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import {
  getMessage,
  interpolateMessage,
  makeStaticMetadata,
} from "@/src/lib/seo";
import { Link } from "@/src/i18n/navigation";

export const instant = false;

const elementNames: Record<AppLocale, Record<string, string>> = {
  bn: { Fire: "অগ্নি", Earth: "পৃথিবী", Air: "বায়ু", Water: "জল" },
  en: { Fire: "Fire", Earth: "Earth", Air: "Air", Water: "Water" },
  hi: { Fire: "अग्नि", Earth: "पृथ्वी", Air: "वायु", Water: "जल" },
};

const planetNames: Record<AppLocale, Record<string, string>> = {
  bn: {
    Sun: "সূর্য",
    Moon: "চন্দ্র",
    Mars: "মঙ্গল",
    Mercury: "বুধ",
    Jupiter: "বৃহস্পতি",
    Venus: "শুক্র",
    Saturn: "শনি",
    Neptune: "নেপচুন",
  },
  en: {},
  hi: {
    Sun: "सूर्य",
    Moon: "चंद्र",
    Mars: "मंगल",
    Mercury: "बुध",
    Jupiter: "बृहस्पति",
    Venus: "शुक्र",
    Saturn: "शनि",
    Neptune: "नेपच्यून",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign: slug } = await params;
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (!sign || !["bn", "en", "hi"].includes(locale)) return {};
  const appLocale = locale as AppLocale;
  await connection();
  const profile = await getSign(appLocale, slug).catch(() => null);
  if (!profile) return {};
  const signName =
    appLocale === "bn" ? sign.bn : appLocale === "hi" ? sign.hi : sign.en;
  const element = elementNames[appLocale][profile.element] ?? profile.element;
  const ruler = planetNames[appLocale][profile.ruler] ?? profile.ruler;
  const values = { sign: signName, element, ruler, dates: profile.dates };
  return makeStaticMetadata({
    locale: appLocale,
    path: `/zodiac/${slug}`,
    title: interpolateMessage(
      getMessage(appLocale, "zodiacProfile", "title"),
      values,
    ),
    description: interpolateMessage(
      getMessage(appLocale, "zodiacProfile", "intro"),
      values,
    ),
  });
}

export default async function ZodiacSignPage({
  params,
}: {
  params: Promise<{ locale: string; sign: string }>;
}) {
  const { locale, sign: slug } = await params;
  if (!zodiacSigns.some((sign) => sign.slug === slug)) notFound();

  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();

  const profile = await getSign(appLocale, slug).catch(() => notFound());
  const signRecord = await db.sign.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!signRecord) notFound();
  const [t, pairs] = await Promise.all([
    getTranslations("zodiacProfile"),
    db.compatibilityPair.findMany({
      where: {
        OR: [{ signAId: signRecord.id }, { signBId: signRecord.id }],
      },
      include: {
        signA: {
          include: { translations: { where: { locale: appLocale as Locale } } },
        },
        signB: {
          include: { translations: { where: { locale: appLocale as Locale } } },
        },
      },
    }),
  ]);

  const traits = Array.isArray(profile.traits)
    ? profile.traits.filter(
        (trait): trait is string => typeof trait === "string",
      )
    : [];
  const matches = pairs
    .map((pair) => {
      const otherSign =
        pair.signAId === signRecord.id ? pair.signB : pair.signA;
      const translation = otherSign.translations[0];
      if (!translation) return null;
      return {
        slug: otherSign.slug,
        name: translation.name,
        symbol: otherSign.symbol,
        score: pair.score,
      };
    })
    .filter((match): match is NonNullable<typeof match> => match !== null)
    .sort((first, second) => second.score - first.score);
  const strongestMatches = matches.slice(0, 3);
  const otherMatches = matches.slice(3);
  const element = elementNames[appLocale][profile.element] ?? profile.element;
  const ruler = planetNames[appLocale][profile.ruler] ?? profile.ruler;

  const details = [
    { label: t("dates"), value: profile.dates, icon: CalendarDays },
    { label: t("element"), value: element, icon: Orbit },
    { label: t("ruler"), value: ruler, icon: Sparkles },
    { label: t("gemstone"), value: profile.gem, icon: Gem },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="hero-gradient px-6 py-9 text-center text-white md:px-10 md:py-12">
          <p className="text-small font-semibold uppercase tracking-[0.18em] text-amber-100">
            {profile.name} · {profile.dates}
          </p>
          <span
            className="mx-auto mt-5 grid size-20 place-items-center rounded-full border border-white/20 bg-white/10 text-5xl"
            aria-hidden="true"
          >
            {profile.symbol}
          </span>
          <h1 className="mt-5 text-display font-bold leading-tight">
            {t("title", { sign: profile.name })}
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-body-lg text-white/85">
            {t("intro", {
              sign: profile.name,
              element,
              ruler,
              dates: profile.dates,
            })}
          </p>
        </div>
      </header>

      <section className="mt-8" aria-labelledby="sign-facts">
        <h2 id="sign-facts" className="text-h2 font-semibold">
          {t("factsTitle")}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {details.map((detail) => {
            const Icon = detail.icon;
            return (
              <article
                key={detail.label}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <span className="grid size-10 place-items-center rounded-full bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {detail.label}
                </p>
                <p className="mt-1 text-h3 font-semibold">{detail.value}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-border bg-card p-6 md:p-8">
        <div className="flex items-center gap-3">
          <Star className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-h2 font-semibold">{t("traitsTitle")}</h2>
        </div>
        {traits.length ? (
          <ul className="mt-5 flex flex-wrap gap-3">
            {traits.map((trait) => (
              <li
                key={trait}
                className="rounded-full border border-primary/10 bg-secondary px-4 py-2 text-small font-semibold text-primary"
              >
                {trait}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-small text-muted-foreground">
            {t("traitsUnavailable")}
          </p>
        )}
      </section>

      <section className="mt-12" aria-labelledby="compatibility">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="compatibility" className="text-h2 font-semibold">
              {t("compatibilityTitle")}
            </h2>
            <p className="mt-2 max-w-[65ch] text-small text-muted-foreground">
              {t("compatibilityDescription")}
            </p>
          </div>
          <Link
            href="/compatibility"
            locale={appLocale}
            className="inline-flex min-h-10 items-center gap-2 text-small font-semibold text-primary hover:underline"
          >
            {t("compareSigns")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {strongestMatches.length ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {strongestMatches.map((match) => (
              <Link
                key={match.slug}
                href={`/zodiac/${match.slug}`}
                locale={appLocale}
                className="flex min-h-24 items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/30"
              >
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="text-3xl">
                    {match.symbol}
                  </span>
                  <span className="font-semibold">{match.name}</span>
                </span>
                <span className="rounded-full bg-secondary px-3 py-1 text-small font-semibold text-primary">
                  {match.score}%
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-border bg-card p-4 text-small text-muted-foreground">
            {t("compatibilityUnavailable")}
          </p>
        )}
        {otherMatches.length ? (
          <details className="mt-4 rounded-2xl border border-border bg-card p-5">
            <summary className="cursor-pointer font-semibold">
              {t("allComparisons")}
            </summary>
            <ul className="mt-4 divide-y divide-border">
              {otherMatches.map((match) => (
                <li
                  key={match.slug}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/zodiac/${match.slug}`}
                    locale={appLocale}
                    className="font-medium hover:text-primary"
                  >
                    {match.name}
                  </Link>
                  <span className="text-small text-muted-foreground">
                    {match.score}%
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <section className="mt-12 rounded-2xl border border-primary/15 bg-primary/5 p-6 md:p-8">
        <h2 className="text-h2 font-semibold">{t("horoscopesTitle")}</h2>
        <p className="mt-2 text-small text-muted-foreground">
          {t("horoscopesDescription", { sign: profile.name })}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {(["daily", "weekly", "monthly", "yearly"] as const).map((period) => (
            <Link
              key={period}
              href={`/${period}/${slug}`}
              locale={appLocale}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-card px-4 text-small font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              {t(period)}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="all-signs">
        <h2 id="all-signs" className="text-h2 font-semibold">
          {t("otherSigns")}
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {zodiacSigns
            .filter((item) => item.slug !== slug)
            .map((item) => {
              const name =
                appLocale === "bn"
                  ? item.bn
                  : appLocale === "hi"
                    ? item.hi
                    : item.en;
              return (
                <Link
                  key={item.slug}
                  href={`/zodiac/${item.slug}`}
                  locale={appLocale}
                  className="flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-3 text-small font-semibold transition hover:border-primary/30 hover:text-primary"
                >
                  <span aria-hidden="true">{item.symbol}</span>
                  {name}
                </Link>
              );
            })}
        </div>
      </section>
    </main>
  );
}
