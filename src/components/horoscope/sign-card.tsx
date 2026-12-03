import { ArrowRight } from "lucide-react";
import { Link } from "@/src/i18n/navigation";
import type { ZodiacSign } from "@/src/constants/signs";

export function SignCard({
  sign,
  locale,
  name: providedName,
  dates: providedDates,
  summary,
  labels,
  readMore,
  href,
}: {
  sign: ZodiacSign;
  locale: "bn" | "en" | "hi";
  name?: string;
  dates?: string;
  summary?: string;
  labels?: { showFull?: string; unavailable?: string };
  readMore?: string;
  href?: string;
}) {
  const name =
    providedName ??
    (locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en);
  const dates =
    providedDates ??
    (locale === "bn"
      ? sign.dates
      : locale === "hi"
        ? sign.datesHi
        : sign.datesEn);
  const target = href ?? `/daily/${sign.slug}`;

  return (
    <article className="group relative flex min-h-64 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_12px_28px_-12px_rgba(91,47,160,.42)]">
      <div className="absolute inset-x-0 top-0 h-1 gold-gradient opacity-0 transition-opacity group-hover:opacity-100" />
      <Link
        href={target}
        locale={locale}
        className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full border border-primary/10 bg-secondary text-2xl text-primary"
          aria-hidden="true"
        >
          {sign.symbol}
        </span>
        <span>
          <span className="block text-h3 font-semibold">{name}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {dates}
          </span>
        </span>
      </Link>
      {summary || labels?.unavailable ? (
        <p className="mt-4 flex-1 line-clamp-4 text-small leading-6 text-muted-foreground">
          {summary ?? labels?.unavailable}
        </p>
      ) : (
        <div className="flex-1" />
      )}
      <Link
        href={target}
        locale={locale}
        className="mt-4 inline-flex min-h-10 items-center justify-between gap-2 rounded-xl bg-secondary px-4 text-small font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {labels?.showFull ?? readMore}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
