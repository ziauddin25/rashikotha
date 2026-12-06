"use client";

import { z } from "zod";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@/src/i18n/navigation";
import { ApiClientError, getApi } from "@/src/lib/api/client";
import { streamChatReply } from "@/src/lib/api/chat-client";
import type { AppLocale } from "@/src/lib/i18n-format";
import { ApiFeedback } from "@/src/components/astrology/api-feedback";

const profileSchema = z.object({
  user: z.object({ id: z.string(), email: z.string() }),
});
type Message = { role: "user" | "assistant"; content: string };

export function JyotishiChat({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    loading: string;
    unavailable: string;
    signIn: string;
    signInLink: string;
    placeholder: string;
    send: string;
    sending: string;
    disclaimer: string;
    emptyTitle: string;
    emptyBody: string;
    you: string;
    jyotishi: string;
  };
}) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getApi("/api/v1/account/me", profileSchema, locale, controller.signal)
      .then(() => setSignedIn(true))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiClientError && cause.status === 401) {
          setSignedIn(false);
          return;
        }
        setError(
          cause instanceof ApiClientError ? cause.message : labels.unavailable,
        );
        setSignedIn(false);
      });
    return () => {
      controller.abort();
      controllerRef.current?.abort();
    };
  }, [labels.unavailable, locale]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || streaming || signedIn !== true) return;

    const conversation = [...messages, { role: "user" as const, content }];
    setMessages([...conversation, { role: "assistant", content: "" }]);
    setPrompt("");
    setError(null);
    setStreaming(true);

    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      await streamChatReply(
        locale,
        conversation,
        (answer) =>
          setMessages([
            ...conversation,
            { role: "assistant", content: answer },
          ]),
        controller.signal,
      );
    } catch (cause) {
      if (controller.signal.aborted) return;
      setMessages(conversation);
      setError(cause instanceof Error ? cause.message : labels.unavailable);
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setStreaming(false);
    }
  }

  if (signedIn === null) {
    return (
      <p role="status" className="text-small text-muted-foreground">
        {labels.loading}
      </p>
    );
  }

  if (!signedIn) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <p className="text-body-lg">{labels.signIn}</p>
        <Link
          href="/account"
          locale={locale}
          className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {labels.signInLink}
        </Link>
        <ApiFeedback error={error} />
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <p className="border-b border-border bg-primary/5 px-5 py-3 text-small text-muted-foreground">
        {labels.disclaimer}
      </p>
      <div
        className="flex min-h-72 flex-col gap-4 p-4 md:min-h-96 md:p-6"
        aria-live="polite"
        aria-relevant="additions text"
      >
        {messages.length === 0 ? (
          <div className="m-auto max-w-md text-center">
            <h2 className="text-h3 font-semibold">{labels.emptyTitle}</h2>
            <p className="mt-2 text-small text-muted-foreground">
              {labels.emptyBody}
            </p>
          </div>
        ) : (
          messages.map((message, index) => (
            <article
              key={`${index}-${message.role}`}
              className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                message.role === "user"
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "mr-auto border border-border bg-background"
              }`}
            >
              <p className="mb-1 text-xs font-semibold opacity-75">
                {message.role === "user" ? labels.you : labels.jyotishi}
              </p>
              <p className="whitespace-pre-wrap text-small">
                {message.content || (streaming ? labels.sending : "")}
              </p>
            </article>
          ))
        )}
      </div>
      <ApiFeedback error={error} />
      <form
        className="flex items-end gap-3 border-t border-border p-4 md:p-5"
        onSubmit={handleSubmit}
      >
        <label className="sr-only" htmlFor="jyotishi-prompt">
          {labels.placeholder}
        </label>
        <textarea
          id="jyotishi-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          className="min-h-12 max-h-36 min-w-0 flex-1 resize-y rounded-xl border border-input bg-background px-3 py-2 text-small"
          placeholder={labels.placeholder}
          maxLength={4000}
          rows={2}
          disabled={streaming}
        />
        <button
          className="min-h-11 shrink-0 rounded-xl cursor-pointer px-4 text-small font-semibold text-primary-foreground disabled:opacity-50"
          type="submit"
          disabled={streaming || !prompt.trim()}
          style={{background: '#010736'}}
        >
          {streaming ? labels.sending : labels.send}
        </button>
      </form>
    </section>
  );
}
