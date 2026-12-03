"use client";

import { Link } from "@/src/i18n/navigation";
import type { ZodiacSign } from "@/src/constants/signs";

export function SignCard({
  sign,
  locale,
  readMore,
  href,
}: {
  sign: ZodiacSign;
  locale: "bn" | "en" | "hi";
  readMore: string;
  href?: string;
}) {
  const name = locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en;
  const dates =
    locale === "bn"
      ? sign.dates
      : locale === "hi"
        ? sign.datesHi
        : sign.datesEn;

  return (
    <Link
      href={href ?? `/daily/${sign.slug}`}
      locale={locale}
      className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_12px_28px_-12px_rgba(91,47,160,.42)]"
    >
      <div className="absolute inset-x-0 top-0 h-1 gold-gradient opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-center justify-between">
        <span
          className="grid size-12 place-items-center rounded-full border border-primary/10 bg-secondary text-2xl text-primary transition-transform duration-200 group-hover:scale-105"
          aria-hidden="true"
        >
          {sign.symbol}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
          {sign.element}
        </span>
      </div>
      <h3 className="mt-4 text-h3">{name}</h3>
      <p className="mt-1 text-small text-muted-foreground">{dates}</p>
      <p className="mt-4 text-small font-semibold text-primary">{readMore} →</p>
    </Link>
  );
}
