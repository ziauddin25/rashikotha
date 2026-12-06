type LegalSection = {
  title: string;
  body: string;
};

export function LegalDocument({
  title,
  introduction,
  sections,
}: {
  title: string;
  introduction: string;
  sections: LegalSection[];
}) {
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="max-w-3xl text-center">
        <h1 className="text-display font-bold">{title}</h1>
        <p className="mt-4 text-body-lg text-muted-foreground">
          {introduction}
        </p>
      </header>
      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-2xl border border-border bg-card p-5 md:p-6"
          >
            <h2 className="text-h3 font-semibold">{section.title}</h2>
            <p className="mt-3 whitespace-pre-line text-small leading-7 text-muted-foreground">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
