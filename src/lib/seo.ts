import type { Metadata } from "next";
import { routing } from "@/src/i18n/routing";
import type { AppLocale } from "@/src/lib/i18n-format";
import bnMessages from "@/messages/bn.json";
import enMessages from "@/messages/en.json";
import hiMessages from "@/messages/hi.json";

const locales = routing.locales;

const messagesByLocale: Record<AppLocale, Record<string, unknown>> = {
  bn: bnMessages,
  en: enMessages,
  hi: hiMessages,
};

function localizedPath(locale: AppLocale, path: string) {
  const suffix = path === "/" ? "" : path;
  return `${locale === "bn" ? "" : `/${locale}`}${suffix}` || "/";
}

export function getMessage(
  locale: AppLocale,
  namespace: string,
  key: string,
): string {
  const ns = messagesByLocale[locale]?.[namespace];
  if (!ns || typeof ns !== "object") return "";
  const value = (ns as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

export function interpolateMessage(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? values[name] : match,
  );
}

export function makeStaticMetadata(input: {
  locale: AppLocale;
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
}): Metadata {
  const { locale, path, title, description, noindex } = input;
  const languages = Object.fromEntries(
    locales.map((item) => [item, localizedPath(item, path)]),
  );
  const canonical = localizedPath(locale, path);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { ...languages, "x-default": languages.bn },
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: canonical,
      siteName: "Rashikotha",
    },
    twitter: { card: "summary", title, description },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

export function translatedPageMetadata(input: {
  locale: string;
  path: string;
  namespace: string;
  titleKey?: string;
  descriptionKey?: string;
  noindex?: boolean;
}): Metadata {
  const locale = input.locale as AppLocale;
  if (!locales.includes(locale)) return {};
  return makeStaticMetadata({
    locale,
    path: input.path,
    title: getMessage(locale, input.namespace, input.titleKey ?? "title"),
    description: getMessage(
      locale,
      input.namespace,
      input.descriptionKey ?? "description",
    ),
    noindex: input.noindex,
  });
}
