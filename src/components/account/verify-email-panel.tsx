"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Link } from "@/src/i18n/navigation";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import type { AppLocale } from "@/src/lib/i18n-format";

const responseSchema = z.object({
  verified: z.literal(true),
  emailChanged: z.boolean(),
  email: z.string().optional(),
});

type Status = "verifying" | "success" | "emailChanged" | "invalid" | "error";

export function VerifyEmailPanel({
  locale,
  token,
  labels,
}: {
  locale: AppLocale;
  token: string;
  labels: {
    verifying: string;
    success: string;
    emailChanged: string;
    invalidToken: string;
    unavailable: string;
    backToAccount: string;
  };
}) {
  const [status, setStatus] = useState<Status>(token ? "verifying" : "invalid");
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    postApi(
      "/api/v1/account/verify-email",
      responseSchema,
      locale,
      { token },
    )
      .then((result) =>
        setStatus(result.emailChanged ? "emailChanged" : "success"),
      )
      .catch((cause: unknown) => {
        if (cause instanceof ApiClientError && cause.code === "INVALID_TOKEN") {
          setStatus("invalid");
          return;
        }
        setStatus("error");
      });
  }, [locale, token]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      {status === "verifying" ? (
        <p role="status" className="text-body text-muted-foreground">
          {labels.verifying}
        </p>
      ) : null}
      {status === "success" || status === "emailChanged" ? (
        <div className="space-y-4">
          <p role="status" className="text-body">
            {status === "emailChanged"
              ? labels.emailChanged
              : labels.success}
          </p>
          <Link
            href="/account"
            locale={locale}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {labels.backToAccount}
          </Link>
        </div>
      ) : null}
      {status === "invalid" || status === "error" ? (
        <div className="space-y-4">
          <p role="status" className="text-body text-muted-foreground">
            {status === "invalid"
              ? labels.invalidToken
              : labels.unavailable}
          </p>
          <Link
            href="/account"
            locale={locale}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {labels.backToAccount}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
