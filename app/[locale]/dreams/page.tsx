import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { DreamSearch } from "@/src/components/content/content-browser";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";
import { Badge } from "@/src/components/ui/badge";
import { translatedPageMetadata } from "@/src/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/dreams",
    namespace: "dreams",
  });
}

export default async function DreamsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const appLocale = locale as AppLocale;
  const t = await getTranslations("dreams");
  const aboutInfo = t.raw("aboutInfo") as {
    intro: string;
    sections: {
      heading: string;
      body?: string;
      intro?: string;
      bullets?: { term: string; text: string }[];
    }[];
  };

  const exploreLinks = [
    { href: "/zodiac", label: t("linkZodiac") },
    { href: "/moon", label: t("linkMoon") },
    { href: "/planets", label: t("linkPlanets") },
    { href: "/panjika", label: t("linkPanjika") },
    { href: "/glossary", label: t("linkGlossary") },
  ];

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 px-4">
      <header className="text-center">
        <Badge variant="gold">{t("eyebrow")}</Badge>
        <h1 className="mt-3 text-5xl mt-5 font-bold">{t("title")}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {t("description")}
        </p>
      </header>
      <div className="mt-8">
        <DreamSearch
          locale={appLocale}
          labels={{
            search: t("search"),
            submit: t("submit"),
            loading: t("loading"),
            error: t("error"),
            empty: t("empty"),
            readMore: t("readMore"),
          }}
        />
      </div>

      <section className="mx-auto py-10">
        <h2 className="text-3xl text-center tracking-tight text-foreground sm:text-3xl">
          {t("aboutTitle")}
        </h2>
        <div className="mx-auto mt-8 max-w-3xl space-y-8 text-[15px] leading-[1.8] text-muted-foreground sm:text-base">
          <p>{aboutInfo.intro}</p>
          {aboutInfo.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="text-xl font-semibold tracking-tight text-foreground">
                {section.heading}
              </h3>
              {section.intro ? <p className="mt-2">{section.intro}</p> : null}
              {section.body ? <p className="mt-2">{section.body}</p> : null}
              {section.bullets ? (
                <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-primary">
                  {section.bullets.map((bullet) => (
                    <li key={bullet.term}>
                      <strong className="font-semibold text-foreground">
                        {bullet.term}:
                      </strong>{" "}
                      {bullet.text}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="" aria-labelledby="dreams-explore">
        <div className="m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2
            id="dreams-explore"
            className="text-center text-3xl tracking-tight text-foreground"
          >
            {t("exploreTitle")}
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {exploreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                locale={appLocale}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-small font-semibold text-primary-foreground transition-colors"
                style={{ background: "#010736" }}
              >
                {link.label} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
