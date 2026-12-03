export function HoroscopeJsonLd({
  headline,
  description,
  url,
  periodUrl,
  homeLabel,
  periodLabel,
  signLabel,
}: {
  headline: string;
  description: string;
  url: string;
  periodUrl: string;
  homeLabel: string;
  periodLabel: string;
  signLabel: string;
}) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://rashikotha.com";
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: homeLabel, item: base },
      { "@type": "ListItem", position: 2, name: periodLabel, item: periodUrl },
      { "@type": "ListItem", position: 3, name: signLabel, item: url },
    ],
  };
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Rashikotha" },
    publisher: { "@type": "Organization", name: "Rashikotha" },
  };
  const json = (value: unknown) =>
    JSON.stringify(value).replace(/</g, "\\u003c");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: json(article) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: json(breadcrumb) }}
      />
    </>
  );
}
