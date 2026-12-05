"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/src/i18n/navigation";
import { LanguageSwitcher } from "@/src/components/common/language-switcher";
import { ThemeToggle } from "@/src/components/common/theme-toggle";
import { Logo } from "@/src/components/common/logo";

export function Header({ locale }: { locale: "bn" | "en" | "hi" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useTranslations("nav");
  const c = useTranslations("common");

  const primaryLinks = [
    // { href: "/daily", label: t("daily") },
    { href: "/zodiac", label: t("zodiac") },
    { href: "/kundli", label: t("kundli") },
    { href: "/chat", label: t("chat") },
  ] as const;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 md:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          locale={locale}
          aria-label="Rashikotha"
        >
          <Logo locale={locale} />
        </Link>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={t("primaryNavigation")}
        >
          {primaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              locale={locale}
              className="px-3 py-3 text-small font-medium underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher label={c("changeLanguage")} />
          <ThemeToggle label={c("changeTheme")} />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl lg:hidden"
            aria-label={menuOpen ? c("closeMenu") : c("openMenu")}
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>
      <nav
        id="mobile-primary-navigation"
        hidden={!menuOpen}
        className="absolute inset-x-0 top-full border-b border-border bg-background/95 p-3 shadow-card backdrop-blur lg:hidden"
        aria-label={t("primaryNavigation")}
      >
        {primaryLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            locale={locale}
            className="block px-3 py-3 text-small font-medium underline-offset-4 hover:text-primary hover:underline"
            onClick={() => setMenuOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
