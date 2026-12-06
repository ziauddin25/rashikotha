"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { zodiacSigns } from "@/src/constants/signs";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";
import { ApiFeedback } from "./api-feedback";

const compatibilitySchema = z.object({
  signA: z.string(),
  signB: z.string(),
  score: z.number().min(0).max(100),
  love: z.unknown(),
  friendship: z.unknown(),
  work: z.unknown(),
});

const categories = ["love", "friendship", "work"] as const;

export function CompatibilityForm({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    signA: string;
    signB: string;
    compare: string;
    loading: string;
    result: string;
    categories: Record<(typeof categories)[number], string>;
    unavailable: string;
  };
}) {
  const [signA, setSignA] = useState("aries");
  const [signB, setSignB] = useState("taurus");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<z.output<
    typeof compatibilitySchema
  > | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await postApi(
        "/api/v1/compatibility",
        compatibilitySchema,
        locale,
        { signA, signB },
      );
      setResult(data);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 md:grid-cols-[1fr_1fr_auto] md:items-end"
        onSubmit={handleSubmit}
      >
        <SignSelect
          id="compatibility-sign-a"
          label={labels.signA}
          locale={locale}
          value={signA}
          onChange={setSignA}
        />
        <SignSelect
          id="compatibility-sign-b"
          label={labels.signB}
          locale={locale}
          value={signB}
          onChange={setSignB}
        />
        <button
          className="inline-flex min-h-11 items-center justify-center rounded-xl cursor-pointer px-5 text-button font-semibold text-primary-foreground disabled:opacity-50"
          type="submit"
          disabled={loading}
          style={{background: '#010736'}}
        >
          {loading ? labels.loading : labels.compare}
        </button>
      </form>

      <ApiFeedback
        loading={loading ? labels.loading : undefined}
        error={error}
      />
      {result ? (
        <section
          className="mt-6 rounded-2xl border border-primary/15 bg-primary/5 p-5 md:p-7"
          aria-live="polite"
        >
          <h2 className="text-h2 font-semibold">{labels.result}</h2>
          <p className="mt-3 text-display font-bold"
           style={{color:'#010736'}}
          >
            {result.score}%
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {categories.map((category) => (
              <article
                key={category}
                className="rounded-xl border border-border bg-card p-4"
              >
                <h3 className="text-h3 font-semibold">
                  {labels.categories[category]}
                </h3>
                <p className="mt-2 text-small text-muted-foreground">
                  {formatResult(result[category])}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function SignSelect({
  id,
  label,
  locale,
  value,
  onChange,
}: {
  id: string;
  label: string;
  locale: AppLocale;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="text-small font-semibold" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {zodiacSigns.map((sign) => (
          <option key={sign.slug} value={sign.slug}>
            {locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en}
          </option>
        ))}
      </select>
    </div>
  );
}

function formatResult(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  return JSON.stringify(value);
}
