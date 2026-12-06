import type { MetadataRoute } from "next";
import { zodiacSigns } from "@/src/constants/signs";
import { addDateDays, getDhakaDateKey } from "@/src/lib/horoscope/dates";

const locales = ["bn", "en", "hi"] as const;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com";

function localizedPath(locale: (typeof locales)[number], path: string) {
  const suffix = path === "/" ? "" : path;
  return `${locale === "bn" ? "" : `/${locale}`}${suffix}` || "/";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];
  const add = (
    path: string,
    frequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "daily",
  ) => {
    const languages = Object.fromEntries(
      locales.map((locale) => [
        locale,
        `${siteUrl}${localizedPath(locale, path)}`,
      ]),
    );
    for (const locale of locales) {
      entries.push({
        url: `${siteUrl}${localizedPath(locale, path)}`,
        lastModified: now,
        changeFrequency: frequency,
        alternates: { languages },
      });
    }
  };
  const today = getDhakaDateKey(now);
  for (const period of ["weekly", "monthly", "yearly"] as const) {
    add(`/${period}`, "daily");
  }
  for (const path of [
    "/",
    "/zodiac",
    "/moon",
    "/planets",
    "/panjika",
    "/kundli",
    "/compatibility",
    "/lucky",
    "/dreams",
    "/glossary",
    "/faq",
    "/chat",
    "/about",
    "/privacy",
    "/terms",
  ] as const) {
    add(path, path === "/" ? "daily" : "weekly");
  }
  for (const sign of zodiacSigns) {
    add(`/daily/${sign.slug}`);
    for (let offset = -30; offset <= 7; offset++) {
      const date = addDateDays(today, offset);
      add(`/daily/${sign.slug}/${date}`);
    }
    add(`/weekly/${sign.slug}`);
    add(`/monthly/${sign.slug}`);
    add(`/yearly/${sign.slug}`, "weekly");
  }
  return entries;
}
