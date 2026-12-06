import type { AppLocale } from "@/src/lib/i18n-format";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export function isTransactionalEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  try {
    const url = new URL(configured);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "http://localhost:3000";
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return "http://localhost:3000";
  }
}

export function localizedAccountUrl(
  locale: AppLocale,
  path: string,
  token: string,
): string {
  const prefix = locale === "bn" ? "" : `/${locale}`;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl()}${prefix}${normalizedPath}?token=${encodeURIComponent(token)}`;
}

export async function sendTransactionalEmail({
  to,
  subject,
  html,
  text,
}: SendEmailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error(`Transactional email failed with status ${response.status}.`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Transactional email request failed:", error);
    return false;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
