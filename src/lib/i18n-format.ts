import { zodiacSigns } from "@/src/constants/signs";

export type AppLocale = "bn" | "en" | "hi";

const locales: Record<AppLocale, string> = {
  bn: "bn-BD",
  hi: "hi-IN",
  en: "en-US",
};

export function formatNumber(value: number, locale: AppLocale) {
  return new Intl.NumberFormat(locales[locale]).format(value);
}

export function formatWeekday(date: Date, locale: AppLocale) {
  return new Intl.DateTimeFormat(locales[locale], {
    timeZone: "Asia/Dhaka",
    weekday: "long",
  }).format(date);
}

export function localizeZodiacSign(name: string, locale: AppLocale) {
  const sign = zodiacSigns.find((item) => item.en === name);
  if (!sign) return name;
  return locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en;
}

export function getDhakaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  if (!year || !month || !day) {
    throw new Error("Unable to format the current Dhaka date.");
  }
  return `${year}-${month}-${day}`;
}

export function formatDate(
  date: Date,
  locale: AppLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  const componentOptions = options
    ? [
        "weekday",
        "era",
        "year",
        "month",
        "day",
        "hour",
        "minute",
        "second",
        "timeZoneName",
      ].some((key) => key in options)
    : false;
  return new Intl.DateTimeFormat(locales[locale], {
    timeZone: "Asia/Dhaka",
    ...(componentOptions ? {} : { dateStyle: "long" as const }),
    ...options,
  }).format(date);
}
