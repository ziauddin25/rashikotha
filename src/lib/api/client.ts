import { z } from "zod";
import type { AppLocale } from "@/src/lib/i18n-format";

const successEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
});

const errorEnvelopeSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: z.string(), message: z.string() }),
});

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export async function requestApi<S extends z.ZodType>(
  path: string,
  schema: S,
  locale: AppLocale,
  init: RequestInit = {},
): Promise<z.output<S>> {
  const separator = path.includes("?") ? "&" : "?";
  const url = `${path}${separator}lang=${encodeURIComponent(locale)}`;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    throw new ApiClientError(
      error instanceof Error ? error.message : "Unable to reach the API.",
      "NETWORK_ERROR",
      0,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiClientError(
      "The API returned an invalid response.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  if (!response.ok) {
    const failure = errorEnvelopeSchema.safeParse(payload);
    if (failure.success) {
      throw new ApiClientError(
        failure.data.error.message,
        failure.data.error.code,
        response.status,
      );
    }
    throw new ApiClientError(
      `The API request failed with status ${response.status}.`,
      "REQUEST_FAILED",
      response.status,
    );
  }

  const envelope = successEnvelopeSchema.safeParse(payload);
  if (!envelope.success) {
    throw new ApiClientError(
      "The API returned an unexpected response.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  const data = schema.safeParse(envelope.data.data);
  if (!data.success) {
    throw new ApiClientError(
      "The API response did not match the expected data format.",
      "INVALID_RESPONSE",
      response.status,
    );
  }
  return data.data;
}

export function getApi<S extends z.ZodType>(
  path: string,
  schema: S,
  locale: AppLocale,
  signal?: AbortSignal,
) {
  return requestApi(path, schema, locale, { method: "GET", signal });
}

export function postApi<S extends z.ZodType, TBody>(
  path: string,
  schema: S,
  locale: AppLocale,
  body: TBody,
  signal?: AbortSignal,
) {
  return requestApi(path, schema, locale, {
    method: "POST",
    body: JSON.stringify(body),
    signal,
  });
}
