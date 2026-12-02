"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";
import { LanguageSwitcher } from "@/src/components/common/language-switcher";
import { ThemeToggle } from "@/src/components/common/theme-toggle";

export function Header({ locale }: { locale: "bn" | "en" | "hi" }) {
  const t = useTranslations("nav");
  const c = useTranslations("common");

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 md:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2"
          locale={locale}
          aria-label="Rashikotha"
        >
          <span className="grid size-9 place-items-center rounded-full bg-primary text-lg text-primary-foreground shadow-[0_6px_18px_-8px_rgba(91,47,160,.8)]">
            র
          </span>
          <span className="font-bold text-h3">রাশিকথা</span>
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Primary navigation"
        >
          <Link
            href="/"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("home")}
          </Link>
          <Link
            href="/zodiac"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("zodiac")}
          </Link>
          <Link
            href="/compatibility"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("compatibility")}
          </Link>
          <Link
            href="/kundli"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("kundli")}
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher label={c("changeLanguage")} />
          <ThemeToggle label={c("changeTheme")} />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl md:hidden"
            aria-label={c("openMenu")}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
