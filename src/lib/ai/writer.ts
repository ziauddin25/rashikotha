import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import type { HoroscopePeriod, Prisma } from "@prisma/client";
import type { SkyFacts, ZodiacSignName } from "@/src/lib/astro";
import {
  createAnthropicClient,
  getWriterModel,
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

let defaultClient: StructuredAiClient | undefined;

function getDefaultClient(): StructuredAiClient {
  defaultClient ??= createAnthropicClient();
  return defaultClient;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown AI generation error";
}

async function requestReviewedContent(input: {
  prompt: string;
  kind: GenerationKind;
  locale: AppLocale;
  previousContent?: readonly HoroscopeContent[];
  additionalReview?: AdditionalReview;
  runtime?: RuntimeOptions;
}): Promise<HoroscopeContent> {
  const client = input.runtime?.client ?? getDefaultClient();
  const logger = input.runtime?.logger ?? defaultLogger;
  const model = input.runtime?.model ?? getWriterModel();
  const maxRetries = input.runtime?.maxRetries ?? 2;
  let feedback: string | undefined;
  let lastError = "The generated horoscope did not pass review";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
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

    const review = reviewHoroscope(
      parsed.data,
      input.runtime?.previousContent ?? [],
    );
    const additionalIssues = input.additionalReview?.(parsed.data) ?? [];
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

    if (issues.length === 0) return parsed.data;

    lastError = issues.join("; ");
    feedback = `Revise the complete response to fix these reviewer issues: ${lastError}`;
  }

  throw new Error(
    `Horoscope ${input.kind} failed after ${maxRetries + 1} attempts: ${lastError}`,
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
  return requestReviewedContent({
    prompt: horoscopeWriterPrompt(input),
    kind: "writer",
    locale: input.locale,
    previousContent: runtime?.previousContent,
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
    additionalReview: (translated) => {
      const issues: string[] = [];
      if (translated.luckyNumber !== source.luckyNumber) {
        issues.push("translation changed the source lucky number");
      }
      if (translated.luckyColor !== source.luckyColor) {
        issues.push("translation changed the source lucky color");
      }
      if (translated.luckyDirection !== source.luckyDirection) {
        issues.push("translation changed the source lucky direction");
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
