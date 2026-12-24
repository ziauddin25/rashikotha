"use client";

import { useRouter } from "next/navigation";
import {
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { z } from "zod";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import { Button } from "@/src/components/ui/button";
import { AdminCard, Field, inputClass } from "./primitives";

const loginResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string().nullable(),
    locale: z.enum(["bn", "en", "hi"]),
  }),
});

const errorMessages: Record<string, string> = {
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  FORBIDDEN: "This account is not authorized for admin access.",
  ADMIN_NOT_CONFIGURED: "Admin access is not configured on the server.",
  RATE_LIMITED: "Too many attempts. Please wait a moment and try again.",
  AUTH_NOT_CONFIGURED: "Authentication is not configured on the server.",
  SERVICE_UNAVAILABLE:
    "Sign-in is temporarily unavailable. Please try again shortly.",
};

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await postApi("/api/admin/login", loginResponseSchema, "en", {
        email,
        password,
      });
      router.replace("/admin");
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiClientError) {
        setError(errorMessages[cause.code] ?? cause.message);
      } else {
        setError("Unable to sign in. Please try again.");
      }
      setBusy(false);
    }
  }

  return (
    <AdminCard className="mx-auto w-full max-w-md p-6">
      <h1 className="text-xl font-bold text-foreground">Admin Sign In</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Restricted to the site owner account.
      </p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="Email">
          <input
            type="email"
            required
            autoComplete="email"
            disabled={!mounted}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            autoComplete="current-password"
            disabled={!mounted}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          disabled={busy || !mounted}
          className="w-full"
        >
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AdminCard>
  );
}
