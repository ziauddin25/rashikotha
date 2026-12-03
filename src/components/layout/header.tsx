"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/src/i18n/navigation";
import { LanguageSwitcher } from "@/src/components/common/language-switcher";
import { ThemeToggle } from "@/src/components/common/theme-toggle";

export function Header({ locale }: { locale: "bn" | "en" | "hi" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useTranslations("nav");
  const c = useTranslations("common");
  const h = useTranslations("home");
  const k = useTranslations("kundli");
  const f = useTranslations("footer");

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
          className="hidden items-center gap-1 lg:flex"
          aria-label={t("primaryNavigation")}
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
            href="/weekly"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {c("weekly")}
          </Link>
          <Link
            href="/monthly"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {c("monthly")}
          </Link>
          <Link
            href="/yearly"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {c("yearly")}
          </Link>
          <Link
            href="/dreams"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("dreams")}
          </Link>
          <Link
            href="/glossary"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("glossary")}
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
          <Link
            href="/chat"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("chat")}
          </Link>
          <Link
            href="/account"
            locale={locale}
            className="rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
          >
            {t("account")}
          </Link>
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
        {[
          { href: "/", label: t("home") },
          { href: "/zodiac", label: t("zodiac") },
          { href: "/weekly", label: c("weekly") },
          { href: "/monthly", label: c("monthly") },
          { href: "/yearly", label: c("yearly") },
          { href: "/lucky", label: h("luckyTitle") },
          { href: "/planets", label: k("planets") },
          { href: "/about", label: f("about") },
          { href: "/dreams", label: t("dreams") },
          { href: "/glossary", label: t("glossary") },
          { href: "/compatibility", label: t("compatibility") },
          { href: "/kundli", label: t("kundli") },
          { href: "/chat", label: t("chat") },
          { href: "/account", label: t("account") },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            locale={locale}
            className="block rounded-lg px-3 py-3 text-small font-medium hover:bg-muted"
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
