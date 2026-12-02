export type AppLocale = "bn" | "en" | "hi";

const locales: Record<AppLocale, string> = {
  bn: "bn-BD",
  hi: "hi-IN",
  en: "en-US",
};

export function formatNumber(value: number, locale: AppLocale) {
  return new Intl.NumberFormat(locales[locale]).format(value);
}

export function formatDate(
  date: Date,
  locale: AppLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locales[locale], {
    timeZone: "Asia/Dhaka",
    dateStyle: "long",
    ...options,
  }).format(date);
}
