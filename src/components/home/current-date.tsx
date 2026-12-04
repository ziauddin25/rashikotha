"use client";

import { useState } from "react";
import { Sun } from "lucide-react";
import { formatDate } from "@/src/lib/i18n-format";
import type { AppLocale } from "@/src/lib/i18n-format";

export function CurrentDate({ locale }: { locale: AppLocale }) {
  const [now] = useState<Date>(() => new Date());

  return (
    <div className="mb-8 flex items-center justify-center gap-3 text-xs font-semibold tracking-widest text-primary uppercase">
      <span className="h-px w-6 bg-primary" />
      <span className="flex items-center gap-1.5">
        <Sun className="size-4 text-amber-500" aria-hidden="true" />
        {formatDate(now, locale)}
      </span>
      <span className="h-px w-6 bg-primary" />
    </div>
  );
}