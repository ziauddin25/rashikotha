import { AlertCircle, CheckCircle2 } from "lucide-react";

export function HoroscopeOverview({
  dateLabel,
  summaryTitle,
  summary,
  highlightsTitle,
  advice,
  cautionTitle,
  caution,
}: {
  dateLabel: string;
  summaryTitle: string;
  summary: string;
  highlightsTitle: string;
  advice: string[];
  cautionTitle: string;
  caution: string;
}) {
  const cleanSummary = summary.trim();
  const cleanAdvice = advice.map((item) => item.trim()).filter(Boolean);
  const cleanCaution = caution.trim();

  if (!cleanSummary && cleanAdvice.length === 0 && !cleanCaution) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-card md:p-8">
      <div className="flex items-center gap-3">
        <span className="h-0.5 w-10 rounded-full bg-accent" aria-hidden="true" />
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          {dateLabel}
        </p>
      </div>

      {cleanSummary ? (
        <>
          <h2 className="mt-3 text-h2 font-semibold text-foreground">
            {summaryTitle}
          </h2>
          <p className="mt-4 max-w-[68ch] whitespace-pre-line text-body-lg leading-8 text-foreground/90">
            {cleanSummary}
          </p>
        </>
      ) : null}

      {cleanAdvice.length > 0 ? (
        <div className="mt-7 border-t border-border/80 pt-6">
          <h3 className="text-h3 font-semibold text-foreground">
            {highlightsTitle}
          </h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-1">
            {cleanAdvice.map((item, index) => (
              <li
                key={`${index}-${item}`}
                className="flex items-start gap-3 text-body leading-7 text-muted-foreground"
              >
                <CheckCircle2
                  className="mt-1 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {cleanCaution ? (
        <aside className="mt-6 flex items-start gap-3 rounded-r-xl border-l-3 border-accent bg-accent/10 px-4 py-3.5">
          <AlertCircle
            className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3 className="text-small font-semibold text-foreground">
              {cautionTitle}
            </h3>
            <p className="mt-1 text-small leading-6 text-muted-foreground">
              {cleanCaution}
            </p>
          </div>
        </aside>
      ) : null}
    </section>
  );
}
