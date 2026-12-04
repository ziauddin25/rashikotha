import { Briefcase, Coins, Heart, HeartPulse, Home } from "lucide-react";
import { formatNumber, type AppLocale } from "@/src/lib/i18n-format";
import type { HoroscopeRatings } from "@/src/lib/horoscope/service";

export type CategoryKey = keyof HoroscopeRatings;

const CATEGORY_META: Record<
  CategoryKey,
  {
    icon: typeof Heart;
    tint: string;
  }
> = {
  love: {
    icon: Heart,
    tint: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  career: {
    icon: Briefcase,
    tint: "bg-primary/10 text-primary",
  },
  money: {
    icon: Coins,
    tint: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
  health: {
    icon: HeartPulse,
    tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  family: {
    icon: Home,
    tint: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
};

export interface HoroscopeCategoryItem {
  key: CategoryKey;
  title: string;
  text: string;
  rating: number;
}

export function HoroscopeCategorySection({
  locale,
  items,
  ratingLabel,
}: {
  locale: AppLocale;
  items: readonly HoroscopeCategoryItem[];
  ratingLabel: string;
}) {
  const visibleItems = items.filter((item) => item.text.trim().length > 0);
  if (visibleItems.length === 0) return null;

  return (
    <section
      aria-label={ratingLabel}
      className="divide-y divide-border/80 overflow-hidden rounded-3xl border border-border bg-card shadow-card"
    >
      {visibleItems.map((item) => {
        const meta = CATEGORY_META[item.key];
        const Icon = meta.icon;
        const stars = Math.max(1, Math.min(5, Math.round(item.rating)));

        return (
          <article key={item.key} className="p-6 transition-colors md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${meta.tint}`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="text-h3 font-semibold text-foreground">
                  {item.title}
                </h2>
              </div>

              <div
                className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1"
                aria-label={`${item.title}: ${formatNumber(stars, locale)} / ${formatNumber(5, locale)}`}
              >
                <span className="text-small tracking-[0.08em] text-amber-500 dark:text-accent">
                  {"★".repeat(stars)}
                  <span className="text-muted-foreground/35">
                    {"★".repeat(5 - stars)}
                  </span>
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  {formatNumber(stars, locale)}/{formatNumber(5, locale)}
                </span>
              </div>
            </div>

            <p className="mt-3.5 max-w-[65ch] text-body leading-7 text-muted-foreground">
              {item.text.trim()}
            </p>
          </article>
        );
      })}
    </section>
  );
}
