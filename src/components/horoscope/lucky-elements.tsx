import { Calendar, Compass, Gem, Hash, Palette } from "lucide-react";
import { formatDate, formatNumber, type AppLocale } from "@/src/lib/i18n-format";

function displayLuckyDays(values: string[], locale: AppLocale) {
  return values
    .map((value) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return formatDate(new Date(`${value}T06:00:00.000Z`), locale, {
          day: "numeric",
          month: "short",
        });
      }
      if (/^\d{1,2}$/.test(value)) {
        const month = Number(value);
        if (month >= 1 && month <= 12) {
          return new Intl.DateTimeFormat(
            locale === "bn" ? "bn-BD" : locale === "hi" ? "hi-IN" : "en-US",
            { month: "short", timeZone: "UTC" },
          ).format(new Date(Date.UTC(2026, month - 1, 1)));
        }
      }
      return value;
    })
    .join(", ");
}

export function LuckyElements({
  locale,
  luckyNumber,
  luckyColor,
  luckyColorHex,
  luckyDirection,
  gemstone,
  luckyDays,
  labels,
}: {
  locale: AppLocale;
  luckyNumber: number;
  luckyColor: string;
  luckyColorHex: string;
  luckyDirection: string;
  gemstone: string;
  luckyDays: string[];
  labels: {
    title: string;
    luckyNumber: string;
    luckyColor: string;
    luckyDirection: string;
    gemstone: string;
    luckyDays: string;
    directionNames: Record<string, string>;
    gemNames: Record<string, string>;
  };
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(luckyColorHex)
    ? luckyColorHex
    : "#b08d57";
  const localizedDirection =
    labels.directionNames[luckyDirection] ?? luckyDirection;
  const localizedGem = labels.gemNames[gemstone] ?? gemstone;
  const formattedDays =
    luckyDays.length > 0 ? displayLuckyDays(luckyDays, locale) : "";

  return (
    <section className="rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.06] to-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h3 font-semibold text-foreground">{labels.title}</h2>
        <span
          className="h-1 w-8 rounded-full gold-gradient"
          aria-hidden="true"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border/80 bg-card p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Hash className="size-3.5 text-primary" aria-hidden="true" />
            <span>{labels.luckyNumber}</span>
          </div>
          <p className="mt-2 text-h1 font-bold leading-none text-primary">
            {formatNumber(luckyNumber, locale)}
          </p>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Palette className="size-3.5 text-primary" aria-hidden="true" />
            <span>{labels.luckyColor}</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-6 shrink-0 rounded-full border border-black/15 shadow-inner dark:border-white/25"
              style={{ backgroundColor: safeHex }}
            />
            <span className="min-w-0 truncate text-small font-semibold text-foreground">
              {luckyColor}
            </span>
          </div>
        </div>
      </div>

      <dl className="mt-3 space-y-2">
        {localizedDirection ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 px-3.5 py-2.5 text-small">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Compass className="size-4 text-primary" aria-hidden="true" />
              {labels.luckyDirection}
            </dt>
            <dd className="font-semibold text-foreground">
              {localizedDirection}
            </dd>
          </div>
        ) : null}

        {localizedGem ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 px-3.5 py-2.5 text-small">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Gem className="size-4 text-primary" aria-hidden="true" />
              {labels.gemstone}
            </dt>
            <dd className="font-semibold text-foreground">{localizedGem}</dd>
          </div>
        ) : null}

        {formattedDays ? (
          <div className="rounded-xl border border-border/70 bg-card/80 px-3.5 py-2.5 text-small">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="size-4 text-primary" aria-hidden="true" />
              {labels.luckyDays}
            </dt>
            <dd className="mt-1 font-semibold text-foreground">
              {formattedDays}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
