import { z } from "zod";
import { ApiClientError } from "./client";
import type { AppLocale } from "@/src/lib/i18n-format";

const errorSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: z.string(), message: z.string() }),
});

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function streamChatReply(
  locale: AppLocale,
  messages: ChatMessage[],
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(
      `/api/v1/jyotishi/chat?lang=${encodeURIComponent(locale)}`,
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "text/plain",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: messages.slice(-20) }),
        signal,
      },
    );
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiClientError(
      error instanceof Error ? error.message : "Unable to reach the chat API.",
      "NETWORK_ERROR",
      0,
    );
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiClientError(
        `The chat request failed with status ${response.status}.`,
        "REQUEST_FAILED",
        response.status,
      );
    }

    const parsed = errorSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ApiClientError(
        `The chat request failed with status ${response.status}.`,
        "REQUEST_FAILED",
        response.status,
      );
    }
    throw new ApiClientError(
      parsed.data.error.message,
      parsed.data.error.code,
      response.status,
    );
  }

  if (!response.body) {
    throw new ApiClientError(
      "The chat response did not contain a stream.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let answer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    answer += decoder.decode(value, { stream: true });
    onText(answer);
  }
  answer += decoder.decode();
  onText(answer);
}
