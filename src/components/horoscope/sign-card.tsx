"use client";

import { Link } from "@/src/i18n/navigation";
import type { ZodiacSign } from "@/src/constants/signs";

export function SignCard({
  sign,
  locale,
  readMore,
}: {
  sign: ZodiacSign;
  locale: "bn" | "en" | "hi";
  readMore: string;
}) {
  const name = locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en;

  return (
    <Link
      href={`/daily/${sign.slug}`}
      locale={locale}
      className="group rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30"
    >
      <div className="flex items-center justify-between">
        <span
          className="grid size-12 place-items-center rounded-full bg-secondary text-2xl"
          aria-hidden="true"
        >
          {sign.symbol}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize">
          {sign.element}
        </span>
      </div>
      <h3 className="mt-4 text-h3">{name}</h3>
      <p className="mt-1 text-small text-muted-foreground">{sign.dates}</p>
      <p className="mt-4 text-small font-semibold text-primary">{readMore} →</p>
    </Link>
  );
}
