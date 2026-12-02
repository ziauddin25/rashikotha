import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["bn", "en", "hi"],
  defaultLocale: "bn",
  localePrefix: "as-needed",
});
