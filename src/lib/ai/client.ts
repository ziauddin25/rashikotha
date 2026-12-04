import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";

const REQUEST_INTERVAL_MS = 4_000;
let nextRequestAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

async function waitForGeminiTurn(): Promise<void> {
  const previous = requestQueue;
  let release!: () => void;
  requestQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  const now = Date.now();
  const startAt = Math.max(now, nextRequestAt);
  nextRequestAt = startAt + REQUEST_INTERVAL_MS;
  release();
  if (startAt > now) {
    await new Promise((resolve) => setTimeout(resolve, startAt - now));
  }
}

const aiConfigSchema = z.object({
  GEMINI_API_KEY: z.string().min(1),
  AI_MODEL_WRITER: z.string().min(1).default("gemini-3.1-flash-lite"),
});

function aiConfig() {
  return aiConfigSchema.parse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    AI_MODEL_WRITER: process.env.AI_MODEL_WRITER?.trim() || undefined,
  });
}

export interface StructuredMessageRequest {
  model: string;
  maxTokens: number;
  system: string;
  prompt: string;
  toolName: string;
  toolDescription: string;
  schema: {
    type: "object";
    properties: Record<string, unknown>;
    required: string[];
    additionalProperties?: boolean;
  };
}

export interface StructuredMessageResult {
  value: unknown;
  inputTokens: number;
  outputTokens: number;
}

export interface StructuredAiClient {
  createStructuredMessage(
    request: StructuredMessageRequest,
  ): Promise<StructuredMessageResult>;
}

export class StructuredAiError extends Error {
  readonly retryable: boolean;
  readonly status?: number;

  constructor(message: string, options: { retryable: boolean; status?: number }) {
    super(message);
    this.name = "StructuredAiError";
    this.retryable = options.retryable;
    this.status = options.status;
  }
}

function normalizeApiError(error: unknown): StructuredAiError {
  if (error instanceof ApiError) {
    const status = error.status;
    const retryable = status === 408 || status === 429 || status >= 500;
    const message =
      status === 429
        ? "Gemini rate limit exceeded (HTTP 429)"
        : status === 408
          ? "Gemini request timed out (HTTP 408)"
          : status >= 500
            ? `Gemini service error (HTTP ${status})`
            : status === 401 || status === 403
              ? `Gemini authentication or permission failed (HTTP ${status})`
              : status === 404
                ? "Gemini model or endpoint was not found (HTTP 404)"
                : `Gemini API request failed (HTTP ${status})`;

    return new StructuredAiError(message, { retryable, status });
  }

  // Fetch/network failures have no HTTP status and may clear on a retry.
  return new StructuredAiError("Gemini network request failed", {
    retryable: true,
  });
}

export function getWriterModel(): string {
  return aiConfig().AI_MODEL_WRITER;
}

export function createGoogleGenAIClient(): StructuredAiClient {
  const config = aiConfig();
  const googleGenAI = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

  return {
    async createStructuredMessage(request) {
      try {
        await waitForGeminiTurn();
        const response = await googleGenAI.models.generateContent({
          model: request.model,
          contents: request.prompt,
          config: {
            systemInstruction: request.system,
            maxOutputTokens: request.maxTokens,
            responseMimeType: "application/json",
            responseJsonSchema: request.schema,
          },
        });

        const text = response.text;
        if (!text) {
          throw new StructuredAiError(
            "Gemini returned an empty structured response",
            { retryable: true },
          );
        }

        let value: unknown;
        try {
          value = JSON.parse(text);
        } catch {
          throw new StructuredAiError(
            "Gemini returned invalid JSON for the structured response",
            { retryable: true },
          );
        }

        return {
          value,
          inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
          outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
        };
      } catch (error) {
        if (error instanceof StructuredAiError) throw error;
        throw normalizeApiError(error);
      }
    },
  };
}
