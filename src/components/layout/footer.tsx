"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";
import { MoonStar } from "lucide-react";

export function Footer({ locale }: { locale: "bn" | "en" | "hi" }) {
  const t = useTranslations("footer");

  return (
    <footer className="border-t border-border/80 bg-[#16112a] text-slate-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1fr_auto] md:px-6 lg:px-8">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
              <MoonStar className="size-5" aria-hidden="true" />
            </span>
            <div className="text-h3 font-bold">{t("about")}</div>
          </div>
          <p className="mt-4 text-small leading-6 text-slate-300">
            {t("disclaimer")}
          </p>
        </div>
        <nav
          className="grid grid-cols-2 gap-x-8 gap-y-3 text-small md:grid-cols-1"
          aria-label={t("navigation")}
        >
          <Link
            href="/about"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("about")}
          </Link>
          <Link
            href="/faq"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("faq")}
          </Link>
          <Link
            href="/settings"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("settings")}
          </Link>
          <Link
            href="/privacy"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("privacy")}
          </Link>
          <Link
            href="/terms"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("terms")}
          </Link>
          <Link
            href="/developers"
            locale={locale}
            className="text-slate-300 transition-colors hover:text-amber-300"
          >
            {t("developers")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
