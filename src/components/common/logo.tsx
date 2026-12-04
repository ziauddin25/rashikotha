"use client";

import Image from "next/image";
import { cn } from "@/src/lib/utils";

const BRAND_NAME = {
  bn: "রাশিকথা",
  en: "Rashikotha",
  hi: "राशिकथा",
} as const;

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[38%] shadow-sm ring-1 ring-primary/15",
        className,
      )}
    >
      <Image
        src="/logo-img/rashikothapr-icon.png"
        alt=""
        width={80}
        height={80}
        loading="eager"
        className="size-full object-cover"
      />
    </span>
  );
}

export function Logo({
  locale,
  className,
  showWordmark = true,
  tone = "default",
}: {
  locale: "bn" | "en" | "hi";
  className?: string;
  showWordmark?: boolean;
  tone?: "default" | "inverse";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5",
        tone === "inverse" ? "text-slate-50" : "text-foreground",
        className,
      )}
    >
      <LogoMark />
      {showWordmark ? (
        <span className="text-h3 font-bold leading-none tracking-tight">
          {BRAND_NAME[locale]}
        </span>
      ) : null}
    </span>
  );
}
