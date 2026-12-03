import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import { SignHoroscopeBoundary } from "@/src/components/horoscope/sign-horoscope-page";
import { zodiacSigns } from "@/src/constants/signs";
import type { HoroscopePeriod } from "@/src/lib/horoscope/dates";
import type { AppLocale } from "@/src/lib/i18n-format";

export async function HoroscopePeriodIndex({
  locale,
  period,
}: {
  locale: string;
  period: HoroscopePeriod;
}) {
  setRequestLocale(locale);
  const common = await getTranslations("common");
  const appLocale = locale as AppLocale;
  return (
    <article className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">
          {common(period)}
        </p>
        <h1 className="mt-2 text-display font-bold">{common(period)}</h1>
      </header>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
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
              href={`/${period}/${sign.slug}`}
              locale={appLocale}
              className="rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40"
            >
              <span className="text-3xl" aria-hidden="true">
                {sign.symbol}
              </span>
              <span className="mt-3 block text-h3 font-semibold">{name}</span>
            </Link>
          );
        })}
      </div>
    </article>
  );
}

export async function HoroscopePeriodDetail({
  locale,
  period,
  slug,
  selector,
}: {
  locale: string;
  period: Exclude<HoroscopePeriod, "daily">;
  slug: string;
  selector?: string;
}) {
  if (!zodiacSigns.some((item) => item.slug === slug)) notFound();
  return (
    <SignHoroscopeBoundary
      locale={locale}
      period={period}
      slug={slug}
      selector={selector}
    />
  );
}
