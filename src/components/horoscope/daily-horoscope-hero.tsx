import { CalendarDays, Compass, HeartHandshake, Orbit } from "lucide-react";
import { Link } from "@/src/i18n/navigation";
import { ZodiacImage } from "@/src/components/horoscope/zodiac-image";
import type { AppLocale } from "@/src/lib/i18n-format";

const ELEMENT_DOT_COLORS: Record<string, string> = {
  fire: "#e5533d",
  earth: "#5e8c4a",
  air: "#3aa0c9",
  water: "#3a6fd8",
};

export interface HeroPeriodTab {
  key: string;
  href: string;
  label: string;
  current: boolean;
}

export function DailyHoroscopeHero({
  locale,
  slug,
  symbol,
  name,
  nameEn,
  transliteration,
  elementKey,
  elementLabel,
  rulerLabel,
  rulerTitle,
  datesLabel,
  dateLabel,
  title,
  introLine,
  artworkAlt,
  periodNavLabel,
  periodTabs,
  profileHref,
  profileLabel,
  compatibilityHref,
  compatibilityLabel,
}: {
  locale: AppLocale;
  slug: string;
  symbol: string;
  name: string;
  nameEn: string;
  transliteration: string;
  elementKey: string;
  elementLabel: string;
  rulerLabel: string;
  rulerTitle: string;
  datesLabel: string;
  dateLabel: string;
  title: string;
  introLine: string;
  artworkAlt: string;
  periodNavLabel: string;
  periodTabs: readonly HeroPeriodTab[];
  profileHref: string;
  profileLabel: string;
  compatibilityHref: string;
  compatibilityLabel: string;
}) {
  const dotColor = ELEMENT_DOT_COLORS[elementKey] ?? "#e8ac14";

  return (
    <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-card" style={{marginBottom: '32px'}}>
      <div className="hero-gradient px-5 py-7 text-white sm:px-7 md:px-10 md:py-9">
        <div className="m-auto flex justify-center">
          <div className="min-w-0">
            <div className="flex flex-wrap justify-center items-center gap-2 text-xs font-semibold text-white/90">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                {elementLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1">
                <Orbit className="size-3.5 text-amber-200" aria-hidden="true" />
                {rulerTitle}: {rulerLabel}
              </span>
              <span className="rounded-full border border-white/15 bg-black/15 px-3 py-1 text-amber-100">
                {datesLabel}
              </span>
            </div>

            <div className="mt-5 flex items-start justify-center gap-4">
              <span
                aria-hidden="true"
                className="grid size-13 shrink-0 place-items-center rounded-2xl border border-amber-200/35 bg-white/12 text-3xl text-amber-100 sm:size-15 sm:text-4xl"
              >
                {symbol}
              </span>
              <div className="min-w-0">
                <p className="text-small font-medium tracking-wide text-amber-100/90">
                  {transliteration} · {nameEn}
                </p>
                <h1 className="mt-1 text-display font-bold leading-tight tracking-tight text-white">
                  {title}
                </h1>
              </div>
            </div>

            <p className="mt-4 max-w-[60ch] text-center text-body leading-relaxed text-white/85">
              {introLine}
            </p>

            <div className="mt-5 flex flex-wrap justify-center items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200/30 bg-black/20 px-3.5 py-2 text-small font-semibold text-amber-100">
                <CalendarDays
                  className="size-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                {dateLabel}
              </span>

              <Link
                href={profileHref}
                locale={locale}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-small font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <Compass className="size-4 text-amber-200" aria-hidden="true" />
                {profileLabel}
              </Link>

              <Link
                href={compatibilityHref}
                locale={locale}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-small font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <HeartHandshake
                  className="size-4 text-amber-200"
                  aria-hidden="true"
                />
                {compatibilityLabel}
              </Link>
            </div>
          </div>

          {/* <div className="mx-auto w-full max-w-md lg:max-w-none">
            <ZodiacImage
              slug={slug}
              alt={artworkAlt}
              caption={`${name} · ${datesLabel}`}
              preload
            />
          </div> */}
        </div>
      </div>

      <nav
        aria-label={periodNavLabel}
        className="border-t border-border bg-card/95 px-4 py-3 sm:px-6"
      >
        <ul className="flex justify-center overflow-scroll flex-nowrap gap-2 overflow-x-auto whitespace-nowrap pb-0.5">
          {periodTabs.map((item) => (
            <li key={item.key} className="shrink-0">
              <Link
                href={item.href}
                locale={locale}
                aria-current={item.current ? "page" : undefined}
                className={
                  item.current
                    ? "inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-small font-semibold text-primary-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    : "inline-flex min-h-10 items-center rounded-full bg-secondary/70 px-5 text-small font-semibold text-secondary-foreground transition hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                }
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
