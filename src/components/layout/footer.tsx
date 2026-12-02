"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";

export function Footer({ locale }: { locale: "bn" | "en" | "hi" }) {
  const t = useTranslations("footer");

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
        <div>
          <div className="font-bold">{t("about")}</div>
          <p className="mt-2 max-w-xl text-small text-muted-foreground">
            {t("disclaimer")}
          </p>
        </div>
        <nav
          className="flex flex-wrap gap-x-5 gap-y-2 text-small"
          aria-label="Footer navigation"
        >
          <Link href="/privacy" locale={locale} className="hover:text-primary">
            {t("privacy")}
          </Link>
          <Link href="/terms" locale={locale} className="hover:text-primary">
            {t("terms")}
          </Link>
          <Link
            href="/developers"
            locale={locale}
            className="hover:text-primary"
          >
            {t("developers")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
