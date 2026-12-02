import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { SignCard } from "@/src/components/horoscope/sign-card";
import { zodiacSigns } from "@/src/constants/signs";
import {
  formatDate,
  formatNumber,
  type AppLocale,
} from "@/src/lib/i18n-format";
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
  const common = await getTranslations("common");
  const nav = await getTranslations("nav");
  const now = new Date();

  const tools = [
    { key: "compatibility", href: "/compatibility", icon: "∞" },
    { key: "panjika", href: "/panjika", icon: "ॐ" },
    { key: "moon", href: "/moon", icon: "☾" },
    { key: "kundli", href: "/kundli", icon: "◇" },
  ];

  return (
    <>
      <section className="hero-gradient text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20 lg:px-8">
          <p className="text-small font-semibold text-amber-200">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 max-w-3xl text-display font-bold leading-[1.25]">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-2xl text-body-lg text-white/85">
            {t("subtitle")}
          </p>
          <p className="mt-6 text-small text-white/75">
            {formatDate(now, appLocale)}
          </p>
          <Link
            href="/zodiac"
            locale={appLocale}
            className="mt-7 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-button font-semibold text-accent-foreground"
          >
            {nav("zodiac")} →
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16 lg:px-8">
        <section aria-labelledby="today-signs">
          <div className="flex items-end justify-between">
            <h2 id="today-signs" className="text-h2 font-semibold">
              {t("todaySigns")}
            </h2>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {zodiacSigns.map((sign) => (
              <SignCard
                key={sign.slug}
                sign={sign}
                locale={appLocale}
                readMore={common("readMore")}
              />
            ))}
          </div>
        </section>

        <section
          className="mt-12 grid gap-4 md:grid-cols-[1fr_320px]"
          aria-label={t("toolsTitle")}
        >
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-h2 font-semibold">{t("toolsTitle")}</h2>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {tools.map((tool) => (
                <Link
                  key={tool.key}
                  href={tool.href}
                  locale={appLocale}
                  className="flex min-h-24 items-center gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-muted"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xl">
                    {tool.icon}
                  </span>
                  <span className="text-small font-semibold">
                    {t(
                      tool.key as
                        "compatibility" | "panjika" | "moon" | "kundli",
                    )}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-h3 font-semibold">{t("luckyTitle")}</h2>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <span className="text-small text-muted-foreground">
                  {t("luckyNumber")}
                </span>
                <span className="text-h2 font-bold text-primary">
                  {formatNumber(8, appLocale)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-small text-muted-foreground">
                  {t("luckyColor")}
                </span>
                <span
                  className="size-8 rounded-full border-4 border-card bg-accent shadow-card"
                  aria-label="gold"
                />
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-12 rounded-2xl border border-border bg-card p-6 md:p-8">
          <h2 className="text-h2 font-semibold">{t("aboutTitle")}</h2>
          <p className="mt-4 max-w-[68ch] text-body-lg text-muted-foreground">
            {t("aboutText")}
          </p>
        </section>
      </div>
    </>
  );
}
