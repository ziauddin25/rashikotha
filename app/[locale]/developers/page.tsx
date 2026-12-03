import { getTranslations, setRequestLocale } from "next-intl/server";

const endpointKeys = [
  "signs",
  "horoscope",
  "panjika",
  "kundli",
  "compatibility",
  "account",
  "savedCharts",
  "personalHoroscope",
  "chat",
  "apiKeys",
  "dreams",
  "glossary",
  "faq",
] as const;

export default async function DevelopersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("developers");

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="max-w-3xl">
        <p className="text-small font-semibold uppercase tracking-wide text-primary">
          Rashikotha API
        </p>
        <h1 className="mt-3 text-display font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>

      <section className="mt-10 rounded-2xl border border-border bg-card p-5 md:p-7">
        <h2 className="text-h2 font-semibold">{t("baseUrlTitle")}</h2>
        <code className="mt-3 block overflow-x-auto rounded-lg bg-muted p-3 text-small">
          /api/v1
        </code>
        <p className="mt-3 text-small text-muted-foreground">
          {t("localeDescription")}
        </p>
        <a
          href="/api/v1/openapi.json"
          className="mt-4 inline-flex text-small font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t("openApi")}
        </a>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-h3 font-semibold">{t("authTitle")}</h2>
          <p className="mt-3 text-small text-muted-foreground">
            {t("authDescription")}
          </p>
          <code className="mt-4 block overflow-x-auto rounded-lg bg-muted p-3 text-small">
            X-API-Key: rashi_live_...
          </code>
          <p className="mt-3 text-small text-muted-foreground">
            {t("sessionDescription")}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-h3 font-semibold">{t("limitsTitle")}</h2>
          <p className="mt-3 text-small text-muted-foreground">
            {t("limitsDescription")}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 font-semibold">{t("endpointsTitle")}</h2>
        <dl className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card px-5">
          {endpointKeys.map((key) => (
            <div
              key={key}
              className="grid gap-1 py-4 sm:grid-cols-[minmax(12rem,0.8fr)_1fr] sm:gap-5"
            >
              <dt className="font-mono text-small font-semibold text-primary">
                {t(`${key}Path`)}
              </dt>
              <dd className="text-small text-muted-foreground">
                {t(`${key}Description`)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="text-h2 font-semibold">{t("exampleTitle")}</h2>
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-slate-950 p-5 text-small text-slate-100">
          <code>{`curl -H "X-API-Key: rashi_live_..." \\
  "https://your-domain.example/api/v1/signs?lang=bn"`}</code>
        </pre>
        <p className="mt-3 text-small text-muted-foreground">
          {t("responseDescription")}
        </p>
      </section>

      <section className="mt-10 rounded-2xl border border-primary/15 bg-primary/5 p-5 md:p-7">
        <h2 className="text-h3 font-semibold">{t("safetyTitle")}</h2>
        <p className="mt-3 text-small text-muted-foreground">
          {t("safetyDescription")}
        </p>
      </section>
    </article>
  );
}
