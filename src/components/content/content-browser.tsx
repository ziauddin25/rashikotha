"use client";

import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import { getApi } from "@/src/lib/api/client";
import { Link } from "@/src/i18n/navigation";
import type { AppLocale } from "@/src/lib/i18n-format";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";

const dreamSchema = z.object({
  slug: z.string(),
  category: z.string(),
  title: z.string(),
  meaning: z.string(),
});
const dreamsSchema = z.array(dreamSchema);
const termSchema = z.object({
  slug: z.string(),
  category: z.string(),
  name: z.string(),
  definition: z.string(),
});
const termsSchema = z.array(termSchema);
const faqSchema = z.object({
  slug: z.string(),
  question: z.string(),
  answer: z.string(),
});
const faqsSchema = z.array(faqSchema);

type Dream = z.output<typeof dreamSchema>;

export function DreamSearch({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    search: string;
    submit: string;
    loading: string;
    error: string;
    empty: string;
    readMore: string;
  };
}) {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [result, setResult] = useState<{
    key: string;
    items: Dream[];
    error: string | null;
  } | null>(null);
  const requestKey = `${locale}:${submittedQuery}`;

  useEffect(() => {
    const controller = new AbortController();
    const queryParam = submittedQuery
      ? `?q=${encodeURIComponent(submittedQuery)}`
      : "";
    getApi(
      `/api/v1/dreams${queryParam}`,
      dreamsSchema,
      locale,
      controller.signal,
    )
      .then((items) => setResult({ key: requestKey, items, error: null }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          items: [],
          error: labels.error,
        });
      });

    return () => controller.abort();
  }, [labels.error, locale, requestKey, submittedQuery]);

  const currentResult = result?.key === requestKey ? result : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedQuery(query.trim());
  }

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row"
      >
        <label className="sr-only" htmlFor="dream-search">
          {labels.search}
        </label>
        <input
          id="dream-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-body"
          placeholder={labels.search}
          maxLength={100}
        />
        <button
          type="submit"
           style={{background: '#010736', paddingInline: '40px'}}
          className="min-h-11 rounded-xl text-button font-semibold text-primary-foreground cursor-pointer"
        >
          {labels.submit}
        </button>
      </form>

      <ApiFeedback
        loading={!currentResult ? labels.loading : undefined}
        error={currentResult?.error}
      />
      {currentResult &&
      currentResult.items.length === 0 &&
      !currentResult.error ? (
        <p className="mt-5 rounded-xl border border-border bg-card p-5 text-small text-muted-foreground">
          {labels.empty}
        </p>
      ) : null}
      {currentResult?.items.length ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {currentResult.items.map((dream) => (
            <li key={dream.slug}>
              <Link
                href={`/dreams/${dream.slug}`}
                locale={locale}
                className="group block h-full rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/30 hover:bg-primary/5"
              >
                <h2 className="text-h3 font-semibold">{dream.title}</h2>
                <p className="mt-2 line-clamp-3 text-small text-muted-foreground">
                  {dream.meaning}
                </p>
                <span className="mt-4 inline-block text-small font-semibold text-primary">
                  {labels.readMore} →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function DreamDetail({
  slug,
  locale,
  labels,
}: {
  slug: string;
  locale: AppLocale;
  labels: { loading: string; error: string };
}) {
  const [result, setResult] = useState<{
    slug: string;
    dream: Dream | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi(
      `/api/v1/dreams/${encodeURIComponent(slug)}`,
      dreamSchema,
      locale,
      controller.signal,
    )
      .then((dream) => setResult({ slug, dream, error: null }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setResult({
          slug,
          dream: null,
          error: labels.error,
        });
      });
    return () => controller.abort();
  }, [labels.error, locale, slug]);

  const current = result?.slug === slug ? result : null;
  return (
    <div className="mt-6">
      <ApiFeedback
        loading={!current ? labels.loading : undefined}
        error={current?.error}
      />
      {current?.dream ? (
        <article className="mt-4 rounded-2xl border border-border bg-card p-6 md:p-8">
          <h2 className="text-h2 font-semibold">{current.dream.title}</h2>
          <p className="mt-5 whitespace-pre-wrap text-body-lg text-muted-foreground">
            {current.dream.meaning}
          </p>
        </article>
      ) : null}
    </div>
  );
}

export function GlossaryList({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: { loading: string; error: string; empty: string };
}) {
  const [result, setResult] = useState<{
    locale: AppLocale;
    terms: z.output<typeof termsSchema>;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/glossary", termsSchema, locale, controller.signal)
      .then((terms) => setResult({ locale, terms, error: null }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setResult({
          locale,
          terms: [],
          error: labels.error,
        });
      });
    return () => controller.abort();
  }, [labels.error, locale]);

  const current = result?.locale === locale ? result : null;
  return (
    <div>
      <ApiFeedback
        loading={!current ? labels.loading : undefined}
        error={current?.error}
      />
      {current && current.terms.length === 0 && !current.error ? (
        <p className="mt-5 rounded-xl border border-border bg-card p-5 text-small text-muted-foreground">
          {labels.empty}
        </p>
      ) : null}
      {current?.terms.length ? (
        <dl className="mt-5 grid gap-4 md:grid-cols-2">
          {current.terms.map((term) => (
            <div
              key={term.slug}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <dt className="text-h3 font-semibold">{term.name}</dt>
              <dd className="mt-2 text-small text-muted-foreground">
                {term.definition}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

export function FaqList({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: { loading: string; error: string; empty: string };
}) {
  const [result, setResult] = useState<{
    locale: AppLocale;
    faqs: z.output<typeof faqsSchema>;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/faq", faqsSchema, locale, controller.signal)
      .then((faqs) => setResult({ locale, faqs, error: null }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setResult({
          locale,
          faqs: [],
          error: labels.error,
        });
      });
    return () => controller.abort();
  }, [labels.error, locale]);

  const current = result?.locale === locale ? result : null;
  return (
    <div>
      <ApiFeedback
        loading={!current ? labels.loading : undefined}
        error={current?.error}
      />
      {current && current.faqs.length === 0 && !current.error ? (
        <p className="mt-5 rounded-xl border border-border bg-card p-5 text-small text-muted-foreground">
          {labels.empty}
        </p>
      ) : null}
      {current?.faqs.length ? (
        <div className="mt-5 space-y-3">
          {current.faqs.map((faq) => (
            <details
              key={faq.slug}
              className="group rounded-2xl border border-border bg-card p-5"
            >
              <summary className="cursor-pointer list-none pr-6 text-h3 font-semibold marker:hidden">
                {faq.question}
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-small text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      ) : null}
    </div>
  );
}
