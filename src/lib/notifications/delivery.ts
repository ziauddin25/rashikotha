import { createHmac, timingSafeEqual } from "node:crypto";
import {
  HoroscopePeriod,
  HoroscopeStatus,
  Locale,
  SubscriptionType,
} from "@prisma/client";
import { sendNotification } from "web-push";
import { db } from "@/src/lib/db";
import { getDhakaDate, type AppLocale } from "@/src/lib/i18n-format";

const notificationCopy: Record<
  AppLocale,
  { subject: string; title: string; body: string }
> = {
  bn: {
    subject: "আজকের রাশিফল প্রস্তুত",
    title: "আজকের রাশিফল",
    body: "আজকের রাশিফল ও আকাশের তথ্য দেখতে রাশিকথা খুলুন।",
  },
  en: {
    subject: "Your daily horoscope is ready",
    title: "Today's horoscope",
    body: "Open Rashikotha to read today's horoscope and sky notes.",
  },
  hi: {
    subject: "आज का राशिफल तैयार है",
    title: "आज का राशिफल",
    body: "आज का राशिफल और आकाश की जानकारी पढ़ने के लिए राशिकथा खोलें।",
  },
};

function configuredBaseUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production.");
  }
  return url;
}

function localePath(base: URL, locale: AppLocale) {
  return new URL(locale === "bn" ? "/" : `/${locale}`, base).toString();
}

export function makeUnsubscribeToken(subscriptionId: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured.");
  const signature = createHmac("sha256", secret)
    .update(subscriptionId)
    .digest("base64url");
  return `${subscriptionId}.${signature}`;
}

export function readUnsubscribeToken(token: string | null) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || !token || token.length > 256) return null;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return null;
  const id = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  let supplied: Buffer;
  try {
    supplied = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  const expected = createHmac("sha256", secret).update(id).digest();
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(expected, supplied)
  ) {
    return null;
  }
  return id;
}

function htmlEscape(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

async function deliverEmail(
  email: string,
  subscriptionId: string,
  locale: AppLocale,
  homeUrl: string,
) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return "skipped" as const;

  const base = configuredBaseUrl();
  const token = makeUnsubscribeToken(subscriptionId);
  const unsubscribeUrl = new URL("/api/notifications/unsubscribe", base);
  unsubscribeUrl.searchParams.set("token", token);
  unsubscribeUrl.searchParams.set("lang", locale);
  const copy = notificationCopy[locale];
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: copy.subject,
      html: `<p>${copy.body}</p><p><a href="${htmlEscape(homeUrl)}">Rashikotha</a></p><p><a href="${htmlEscape(unsubscribeUrl.toString())}">Unsubscribe from daily emails</a></p>`,
      text: `${copy.body}\n${homeUrl}\n\nUnsubscribe: ${unsubscribeUrl.toString()}`,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl.toString()}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Email provider returned HTTP ${response.status}.`);
  }
  return "sent" as const;
}

async function deliverPush(
  endpoint: string,
  p256dh: string,
  auth: string,
  locale: AppLocale,
  homeUrl: string,
) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return "skipped" as const;
  const copy = notificationCopy[locale];
  await sendNotification(
    { endpoint, keys: { p256dh, auth } },
    JSON.stringify({
      title: copy.title,
      body: copy.body,
      url: homeUrl,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    }),
    {
      TTL: 60 * 60 * 24,
      urgency: "normal",
      gcmAPIKey: process.env.FCM_SERVER_KEY,
      vapidDetails: { subject, publicKey, privateKey },
    },
  );
  return "sent" as const;
}

export async function sendDailyNotifications() {
  const base = configuredBaseUrl();
  const date = getDhakaDate();
  const startDate = new Date(`${date}T00:00:00.000Z`);
  const published = await db.horoscope.count({
    where: {
      period: HoroscopePeriod.daily,
      startDate,
      status: HoroscopeStatus.published,
    },
  });
  const expectedPublished = (await db.sign.count()) * Object.values(Locale).length;
  if (!expectedPublished || published < expectedPublished) {
    return {
      skipped: true,
      reason: "Daily horoscopes are not fully published yet.",
    };
  }

  const subscriptions = await db.subscription.findMany({
    where: { active: true },
    select: {
      id: true,
      type: true,
      email: true,
      endpoint: true,
      p256dh: true,
      auth: true,
      user: { select: { locale: true } },
    },
  });
  const stats = {
    emailSent: 0,
    emailFailed: 0,
    emailSkipped: 0,
    pushSent: 0,
    pushFailed: 0,
    pushSkipped: 0,
    pushExpired: 0,
  };

  for (let offset = 0; offset < subscriptions.length; offset += 10) {
    const batch = subscriptions.slice(offset, offset + 10);
    await Promise.all(
      batch.map(async (subscription) => {
        const locale = subscription.user.locale as AppLocale;
        const homeUrl = localePath(base, locale);
        if (subscription.type === SubscriptionType.email) {
          if (!subscription.email) return;
          try {
            const result = await deliverEmail(
              subscription.email,
              subscription.id,
              locale,
              homeUrl,
            );
            stats[result === "sent" ? "emailSent" : "emailSkipped"]++;
          } catch (error) {
            console.error("Email notification failed:", error);
            stats.emailFailed++;
          }
          return;
        }
        if (
          !subscription.endpoint ||
          !subscription.p256dh ||
          !subscription.auth
        ) {
          return;
        }
        try {
          const result = await deliverPush(
            subscription.endpoint,
            subscription.p256dh,
            subscription.auth,
            locale,
            homeUrl,
          );
          stats[result === "sent" ? "pushSent" : "pushSkipped"]++;
        } catch (error) {
          const statusCode =
            typeof error === "object" && error !== null && "statusCode" in error
              ? Number(error.statusCode)
              : 0;
          console.error("Push notification failed:", statusCode || error);
          if (statusCode === 404 || statusCode === 410) {
            await db.subscription.update({
              where: { id: subscription.id },
              data: { active: false },
            });
            stats.pushExpired++;
          } else {
            stats.pushFailed++;
          }
        }
      }),
    );
  }
  return { date, ...stats };
}

export function unsubscribePage(locale: AppLocale, token: string) {
  const localizedCopy: Record<
    AppLocale,
    { title: string; prompt: string; button: string }
  > = {
    bn: {
      title: "ইমেইল বিজ্ঞপ্তি বন্ধ করুন",
      prompt: "আপনি কি দৈনিক রাশিফলের ইমেইল বন্ধ করতে চান?",
      button: "সাবস্ক্রিপশন বন্ধ করুন",
    },
    en: {
      title: "Unsubscribe from email alerts",
      prompt: "Stop receiving daily horoscope emails?",
      button: "Unsubscribe",
    },
    hi: {
      title: "ईमेल सूचनाएं बंद करें",
      prompt: "क्या आप दैनिक राशिफल ईमेल बंद करना चाहते हैं?",
      button: "सदस्यता बंद करें",
    },
  };
  const copy = localizedCopy[locale];
  const safeToken = encodeURIComponent(token);
  return `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.title}</title><body style="font:16px system-ui;max-width:36rem;margin:12vh auto;padding:1rem;color:#1b1830"><main style="border:1px solid #ddd6e8;border-radius:1rem;padding:2rem"><h1>${copy.title}</h1><p>${copy.prompt}</p><form method="post" action="/api/notifications/unsubscribe?token=${safeToken}"><button style="min-height:44px;border:0;border-radius:.75rem;padding:0 1rem;background:#5b2fa0;color:white;font-weight:600">${copy.button}</button></form></main></body></html>`;
}
