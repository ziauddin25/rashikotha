"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/src/i18n/navigation";
import { Logo } from "@/src/components/common/logo";

type FooterLink = { href: string; label: string };

function FooterColumn({
  title,
  links,
  locale,
}: {
  title: string;
  links: FooterLink[];
  locale: "bn" | "en" | "hi";
}) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
        {title}
      </h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              locale={locale}
              className="text-small text-slate-300 transition-colors hover:text-amber-300"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ locale }: { locale: "bn" | "en" | "hi" }) {
  const t = useTranslations("footer");
  const year = new Date().getFullYear();

  const toolLinks: FooterLink[] = [
    { href: "/compatibility", label: t("compatibility") },
    { href: "/lucky", label: t("lucky") },
    { href: "/moon", label: t("moon") },
    { href: "/planets", label: t("planets") },
    { href: "/panjika", label: t("panjika") },
    { href: "/kundli", label: t("kundli") },
  ];
  const infoLinks: FooterLink[] = [
    { href: "/dreams", label: t("dreams") },
    { href: "/glossary", label: t("glossary") },
    { href: "/faq", label: t("faq") },
    { href: "/about", label: t("aboutPage") },
  ];
  const utilityLinks: FooterLink[] = [
    { href: "/account", label: t("account") },
    { href: "/settings", label: t("settings") },
    { href: "/developers", label: t("developers") },
    { href: "/privacy", label: t("privacy") },
    { href: "/terms", label: t("terms") },
  ];

  return (
    <footer className="relative isolate overflow-hidden border-t border-border/80 bg-[#16112a] text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_15%_0%,rgba(139,92,246,0.22),transparent_70%)]"
      />
      <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              locale={locale}
              className="inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              aria-label="Rashikotha"
            >
              <Logo locale={locale} tone="inverse" />
            </Link>
            <p className="mt-5 max-w-xs text-small leading-6 text-slate-300">
              {t("disclaimer")}
            </p>
          </div>
          <FooterColumn
            title={t("toolsGroup")}
            links={toolLinks}
            locale={locale}
          />
          <FooterColumn
            title={t("infoGroup")}
            links={infoLinks}
            locale={locale}
          />
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 md:flex-row md:items-center md:justify-between">
          <nav
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-small"
            aria-label={t("navigation")}
          >
            {utilityLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                locale={locale}
                className="text-slate-300 transition-colors hover:text-amber-300"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-small text-slate-400">
            © {year} {t("about")}
          </p>
        </div>
      </div>
    </footer>
  );
}
