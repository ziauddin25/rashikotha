import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("daily");
  return (
    <div
      aria-busy="true"
      aria-label={t("loading")}
      className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12"
    >
      <p className="sr-only">{t("loading")}</p>
      <div className="animate-pulse space-y-5">
        <div className="h-64 rounded-3xl bg-secondary" />
        <div className="h-12 rounded-full bg-secondary" />
        <div className="aspect-[16/9] rounded-3xl bg-secondary" />
        <div className="h-52 rounded-2xl bg-secondary" />
      </div>
    </div>
  );
}
