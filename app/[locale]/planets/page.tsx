import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { PlanetsViewer } from "@/src/components/astrology/sky-viewer";
import { getDhakaDate, type AppLocale } from "@/src/lib/i18n-format";

export default async function PlanetsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const moon = await getTranslations("moon");
  const kundli = await getTranslations("kundli");
  const home = await getTranslations("home");
  const labels = {
    date: moon("date"),
    loading: moon("loading"),
    planet: kundli("planet"),
    sign: kundli("sign"),
    degree: "°",
    unavailable: moon("unavailable"),
  };
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 max-w-3xl">
        <p className="text-small font-semibold text-primary">
          {kundli("planets")}
        </p>
        <h1 className="mt-2 text-display font-bold">{kundli("planets")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {home("subtitle")}
        </p>
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-small text-muted-foreground">
            {moon("loading")}
          </p>
        }
      >
        <CurrentPlanets locale={locale as AppLocale} labels={labels} />
      </Suspense>
    </article>
  );
}

async function CurrentPlanets({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: React.ComponentProps<typeof PlanetsViewer>["labels"];
}) {
  await connection();
  return (
    <PlanetsViewer
      locale={locale}
      initialDate={getDhakaDate()}
      labels={labels}
    />
  );
}
