import { MoonStar, Sparkles } from "lucide-react";
import type { SkyFacts } from "@/src/lib/astro";
import {
  formatNumber,
  localizeZodiacSign,
  type AppLocale,
} from "@/src/lib/i18n-format";
import type { HoroscopeRatings } from "@/src/lib/horoscope/service";

const RATING_KEYS: readonly (keyof HoroscopeRatings)[] = [
  "love",
  "career",
  "money",
  "health",
  "family",
];

export function DailyHighlights({
  locale,
  ratings,
  sky,
  labels,
}: {
  locale: AppLocale;
  ratings: HoroscopeRatings | null;
  sky: SkyFacts;
  labels: {
    highlightsTitle: string;
    skySnapshotTitle: string;
    tithi: string;
    moon: string;
    phase: string;
    categories: Record<keyof HoroscopeRatings, string>;
    paksha: Record<string, string>;
    tithiNames: Record<string, string>;
    moonPhaseNames: Record<string, string>;
  };
}) {
  const pakshaLabel = labels.paksha[sky.tithi.paksha] ?? sky.tithi.paksha;
  const tithiName = labels.tithiNames[sky.tithi.name] ?? sky.tithi.name;
  const phaseName =
    labels.moonPhaseNames[sky.moonPhase.name] ?? sky.moonPhase.name;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      {ratings ? (
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-h3 font-semibold text-foreground">
              {labels.highlightsTitle}
            </h2>
          </div>

          <dl className="mt-4 space-y-3">
            {RATING_KEYS.map((key) => {
              const score = Math.max(1, Math.min(5, Math.round(ratings[key])));
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-small">
                    <dt className="font-medium text-foreground">
                      {labels.categories[key]}
                    </dt>
                    <dd className="text-xs font-semibold text-muted-foreground">
                      {formatNumber(score, locale)}/{formatNumber(5, locale)}
                    </dd>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-secondary"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${score * 20}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}

      <div className={ratings ? "mt-6 border-t border-border pt-5" : ""}>
        <div className="flex items-center gap-2">
          <MoonStar className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-small font-semibold uppercase tracking-wide text-muted-foreground">
            {labels.skySnapshotTitle}
          </h3>
        </div>
        <dl className="mt-3 divide-y divide-border/70 text-small">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-muted-foreground">{labels.moon}</dt>
            <dd className="font-semibold text-foreground">
              {localizeZodiacSign(sky.moonSign, locale)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-muted-foreground">{labels.phase}</dt>
            <dd className="text-right font-semibold text-foreground">
              {phaseName}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-muted-foreground">{labels.tithi}</dt>
            <dd className="text-right font-semibold text-foreground">
              {pakshaLabel} {tithiName}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
