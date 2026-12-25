import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import type { HoroscopePeriod, Prisma } from "@prisma/client";
import type { SkyFacts, ZodiacSignName } from "@/src/lib/astro";
import { addDateDays } from "@/src/lib/horoscope/dates";
import {
  createGoogleGenAIClient,
  getWriterModel,
  StructuredAiError,
  type StructuredAiClient,
} from "./client";
import {
  horoscopeJsonSchema,
  horoscopeSchema,
  type HoroscopeContent,
} from "./schemas";
import { horoscopeTranslatorPrompt, horoscopeWriterPrompt } from "./prompts";
import { reviewHoroscope } from "./reviewer";

type GenerationKind = "writer" | "translator";
type GenerationStatus = "passed" | "rejected" | "failed";

interface GenerationLogEntry {
  kind: GenerationKind;
  locale: AppLocale;
  model: string;
  tokens: number;
  retries: number;
  status: GenerationStatus;
  details: Prisma.InputJsonObject;
}

export type GenerationLogger = (entry: GenerationLogEntry) => Promise<void>;

const defaultLogger: GenerationLogger = async (entry) => {
  await db.generationLog.create({ data: entry });
};

interface RuntimeOptions {
  client?: StructuredAiClient;
  logger?: GenerationLogger;
  model?: string;
  maxRetries?: number;
  previousContent?: readonly HoroscopeContent[];
}

type AdditionalReview = (content: HoroscopeContent) => string[];
type ContentNormalizer = (content: HoroscopeContent) => HoroscopeContent;

const periodFields = ["weekly", "monthly", "yearly"] as const;

function keepOnlyPeriodFields(
  content: HoroscopeContent,
  keep: (field: (typeof periodFields)[number]) => boolean,
): HoroscopeContent {
  const result = { ...content };
  for (const field of periodFields) {
    if (!keep(field)) delete result[field];
  }
  return result;
}

function periodNormalizer(period: HoroscopePeriod): ContentNormalizer {
  return (content) =>
    keepOnlyPeriodFields(content, (field) => field === period);
}

function sourceNormalizer(source: HoroscopeContent): ContentNormalizer {
  return (content) =>
    keepOnlyPeriodFields(
      content,
      (field) => source[field] !== undefined,
    );
}

let defaultClient: StructuredAiClient | undefined;

function getDefaultClient(): StructuredAiClient {
  defaultClient ??= createGoogleGenAIClient();
  return defaultClient;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown AI generation error";
}

function retryDelayMs(attempt: number, status?: number): number {
  if (status && status >= 500) {
    return Math.min(4000 * 2 ** attempt, 16_000);
  }
  return Math.min(1000 * 2 ** attempt, 8000);
}

async function requestReviewedContent(input: {
  prompt: string;
  kind: GenerationKind;
  locale: AppLocale;
  previousContent?: readonly HoroscopeContent[];
  additionalReview?: AdditionalReview;
  normalizeContent?: ContentNormalizer;
  runtime?: RuntimeOptions;
}): Promise<HoroscopeContent> {
  const client = input.runtime?.client ?? getDefaultClient();
  const logger = input.runtime?.logger ?? defaultLogger;
  const model = input.runtime?.model ?? getWriterModel();
  const maxRetries = input.runtime?.maxRetries ?? 2;
  let feedback: string | undefined;
  let lastError = "The generated horoscope did not pass review";
  let attempts = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts++;
    let response: Awaited<
      ReturnType<StructuredAiClient["createStructuredMessage"]>
    >;

    try {
      response = await client.createStructuredMessage({
        model,
        maxTokens: 1400,
        system:
          "You are a careful multilingual horoscope writer. Follow the supplied facts and safety rules exactly. Return the requested structured output only.",
        prompt: `${input.prompt}${feedback ? `\n\n${feedback}` : ""}`,
        toolName: "submit_horoscope",
        toolDescription:
          "Submit an original horoscope matching the required typed content schema.",
        schema: horoscopeJsonSchema,
      });
    } catch (error) {
      lastError = errorMessage(error);
      await logger({
        kind: input.kind,
        locale: input.locale,
        model,
        tokens: 0,
        retries: attempt,
        status: "failed",
        details: { error: lastError },
      });
      if (error instanceof StructuredAiError && !error.retryable) break;
      if (attempt < maxRetries) {
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            retryDelayMs(
              attempt,
              error instanceof StructuredAiError ? error.status : undefined,
            ),
          ),
        );
      }
      feedback = `The previous attempt failed: ${lastError}. Return a complete valid structured response.`;
      continue;
    }

    const parsed = horoscopeSchema.safeParse(response.value);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      lastError = "Structured horoscope failed Zod validation";
      await logger({
        kind: input.kind,
        locale: input.locale,
        model,
        tokens: response.inputTokens + response.outputTokens,
        retries: attempt,
        status: "rejected",
        details: { issues },
      });
      feedback = `Correct these schema issues and return the full response: ${JSON.stringify(issues)}`;
      continue;
    }

    const normalized = input.normalizeContent?.(parsed.data) ?? parsed.data;
    const review = reviewHoroscope(
      normalized,
      input.runtime?.previousContent ?? [],
    );
    const additionalIssues = input.additionalReview?.(normalized) ?? [];
    const issues = [...review.issues, ...additionalIssues];
    await logger({
      kind: input.kind,
      locale: input.locale,
      model,
      tokens: response.inputTokens + response.outputTokens,
      retries: attempt,
      status: issues.length === 0 ? "passed" : "rejected",
      details: { issues },
    });

    if (issues.length === 0) return normalized;

    lastError = issues.join("; ");
    feedback = `Revise the complete response to fix these reviewer issues: ${lastError}`;
  }

  throw new Error(
    `Horoscope ${input.kind} failed after ${attempts} attempt${attempts === 1 ? "" : "s"}: ${lastError}`,
  );
}

export async function generateHoroscope(
  input: {
    sign: ZodiacSignName;
    period: HoroscopePeriod;
    date: string;
    locale: AppLocale;
    facts: SkyFacts;
  },
  runtime?: RuntimeOptions,
): Promise<HoroscopeContent> {
  const periodReview: AdditionalReview = (content) => {
    const issues: string[] = [];
    if (input.period === "daily") {
      if (content.weekly || content.monthly || content.yearly) {
        issues.push(
          "daily reading must not include period-specific collections",
        );
      }
    } else if (input.period === "weekly") {
      if (!content.weekly || content.monthly || content.yearly) {
        issues.push("weekly reading must include only the weekly structure");
      } else {
        const expectedDates = Array.from({ length: 7 }, (_, index) =>
          addDateDays(input.date, index),
        );
        if (
          content.weekly.days.some(
            (day, index) => day.date !== expectedDates[index],
          )
        ) {
          issues.push(
            "weekly entries must cover each date from Monday through Sunday",
          );
        }
      }
    } else if (input.period === "monthly") {
      if (!content.monthly || content.weekly || content.yearly) {
        issues.push("monthly reading must include only the monthly structure");
      } else {
        const [year, month] = input.date.split("-").map(Number);
        const withinMonth = (value: string) => {
          const date = new Date(`${value}T00:00:00.000Z`);
          return (
            Number.isFinite(date.getTime()) &&
            date.getUTCFullYear() === year &&
            date.getUTCMonth() + 1 === month
          );
        };
        if (
          [...content.monthly.bestDates, ...content.monthly.carefulDates].some(
            (value) => !withinMonth(value),
          )
        ) {
          issues.push(
            "monthly best and careful dates must fall inside the selected month",
          );
        }
      }
    } else if (!content.yearly || content.weekly || content.monthly) {
      issues.push("yearly reading must include only the yearly structure");
    }
    return issues;
  };
  return requestReviewedContent({
    prompt: horoscopeWriterPrompt(input),
    kind: "writer",
    locale: input.locale,
    previousContent: runtime?.previousContent,
    additionalReview: periodReview,
    normalizeContent: periodNormalizer(input.period),
    runtime,
  });
}

export async function translateHoroscope(
  source: HoroscopeContent,
  targetLocale: "en" | "hi",
  runtime?: RuntimeOptions,
): Promise<HoroscopeContent> {
  return requestReviewedContent({
    prompt: horoscopeTranslatorPrompt({ source, targetLocale }),
    kind: "translator",
    locale: targetLocale,
    previousContent: runtime?.previousContent,
    normalizeContent: sourceNormalizer(source),
    additionalReview: (translated) => {
      const issues: string[] = [];
      if (translated.luckyNumber !== source.luckyNumber) {
        issues.push("translation changed the source lucky number");
      }
      if (!translated.luckyColor.trim()) {
        issues.push("translation has an empty lucky color");
      }
      if (translated.luckyColorHex !== source.luckyColorHex) {
        issues.push("translation changed the source lucky color hex value");
      }
      if (translated.luckyDirection !== source.luckyDirection) {
        issues.push("translation changed the source lucky direction");
      }
      if (source.weekly) {
        if (
          !translated.weekly ||
          source.weekly.days.some(
            (day, index) =>
              translated.weekly?.days[index]?.date !== day.date ||
              translated.weekly?.days[index]?.mood !== day.mood,
          )
        ) {
          issues.push("translation changed weekly dates or mood ratings");
        }
      }
      if (source.monthly) {
        if (
          !translated.monthly ||
          JSON.stringify(translated.monthly.bestDates) !==
            JSON.stringify(source.monthly.bestDates) ||
          JSON.stringify(translated.monthly.carefulDates) !==
            JSON.stringify(source.monthly.carefulDates)
        ) {
          issues.push("translation changed monthly dates");
        }
      }
      if (source.yearly) {
        if (
          !translated.yearly ||
          JSON.stringify(
            translated.yearly.keyMonths.map((item) => item.month),
          ) !==
            JSON.stringify(source.yearly.keyMonths.map((item) => item.month)) ||
          JSON.stringify(translated.yearly.monthRatings) !==
            JSON.stringify(source.yearly.monthRatings)
        ) {
          issues.push("translation changed yearly month labels or ratings");
        }
      }
      if (
        (["love", "career", "money", "health", "family"] as const).some(
          (section) => translated.ratings[section] !== source.ratings[section],
        )
      ) {
        issues.push("translation changed the source ratings");
      }
      return issues;
    },
    runtime,
  });
}
