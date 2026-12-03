import { randomBytes } from "node:crypto";
import { ApiPlan, Locale, SubscriptionType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import {
  assertAuthConfigured,
  clearSessionCookie,
  createSessionToken,
  getAuthenticatedUser,
  setSessionCookie,
} from "./auth";
import { ApiError, readJsonBody, successResponse } from "./http";
import { hashApiKey } from "./rate-limit";
import type { NextRequest } from "next/server";

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
const passwordSchema = z
  .string()
  .min(12)
  .max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Password must not exceed 72 UTF-8 bytes.",
  });

const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    name: z.string().trim().min(1).max(80).optional(),
    locale: z.enum(["bn", "en", "hi"]).default("bn"),
  })
  .strict();

const loginSchema = z
  .object({ email: emailSchema, password: z.string().min(1).max(72) })
  .strict();

const profileSchema = z
  .object({
    name: z.string().trim().min(1).max(80).nullable().optional(),
    locale: z.enum(["bn", "en", "hi"]).optional(),
  })
  .strict()
  .refine((value) => value.name !== undefined || value.locale !== undefined, {
    message: "At least one profile field must be provided.",
  });

const notificationSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("push"),
      endpoint: z
        .string()
        .url()
        .max(2048)
        .refine((value) => new URL(value).protocol === "https:", {
          message: "Push endpoints must use HTTPS.",
        }),
      p256dh: z.string().min(16).max(256),
      auth: z.string().min(8).max(256),
    })
    .strict(),
  z.object({ type: z.literal("email"), email: emailSchema }).strict(),
]);

export async function registerAccount(request: NextRequest, locale: AppLocale) {
  assertAuthConfigured();
  const input = await readJsonBody(request, registerSchema);
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new ApiError(
      "An account with this email already exists.",
      "EMAIL_IN_USE",
      409,
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  let user: {
    id: string;
    email: string;
    name: string | null;
    locale: Locale;
  };
  try {
    user = await db.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        locale: input.locale,
      },
      select: { id: true, email: true, name: true, locale: true },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new ApiError(
        "An account with this email already exists.",
        "EMAIL_IN_USE",
        409,
      );
    }
    throw error;
  }

  const response = successResponse({ user }, locale, { status: 201 });
  setSessionCookie(response, await createSessionToken(user.id));
  return response;
}

export async function loginAccount(request: NextRequest, locale: AppLocale) {
  const input = await readJsonBody(request, loginSchema);
  const user = await db.user.findUnique({
    where: { email: input.email },
  });
  if (
    !user ||
    user.deletedAt ||
    !(await bcrypt.compare(input.password, user.passwordHash))
  ) {
    throw new ApiError(
      "Email or password is incorrect.",
      "INVALID_CREDENTIALS",
      401,
    );
  }

  const response = successResponse(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        locale: user.locale,
      },
    },
    locale,
  );
  setSessionCookie(response, await createSessionToken(user.id));
  return response;
}

export function logoutAccount(locale: AppLocale) {
  const response = successResponse({ loggedOut: true }, locale);
  clearSessionCookie(response);
  return response;
}

export async function getProfile(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  return successResponse({ user }, locale);
}

export async function updateProfile(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  const input = await readJsonBody(request, profileSchema);
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.locale ? { locale: input.locale } : {}),
    },
    select: { id: true, email: true, name: true, locale: true },
  });
  return successResponse({ user: updated }, locale);
}

export async function deleteAccount(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  await db.$transaction(async (transaction) => {
    await transaction.chart.deleteMany({ where: { userId: user.id } });
    await transaction.user.delete({ where: { id: user.id } });
  });
  const response = successResponse({ deleted: true }, locale);
  clearSessionCookie(response);
  return response;
}

export async function createApiKey(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  const raw = `rashi_live_${randomBytes(32).toString("base64url")}`;
  const dailyLimit = 100;
  const record = await db.apiKey.create({
    data: {
      keyHash: hashApiKey(raw),
      ownerId: user.id,
      plan: ApiPlan.free,
      dailyLimit,
      resetAt: new Date(Date.now() + 86_400_000),
    },
    select: { id: true, plan: true, dailyLimit: true, createdAt: true },
  });
  return successResponse(
    {
      id: record.id,
      key: raw,
      plan: record.plan,
      dailyLimit: record.dailyLimit,
      createdAt: record.createdAt.toISOString(),
      warning: "This key is shown once. Store it securely.",
    },
    locale,
    { status: 201 },
  );
}

export async function listApiKeys(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  const apiKeys = await db.apiKey.findMany({
    where: { ownerId: user.id, active: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      dailyLimit: true,
      usage: true,
      resetAt: true,
      createdAt: true,
    },
  });
  const now = new Date();
  return successResponse(
    {
      apiKeys: apiKeys.map(({ resetAt, ...apiKey }) => ({
        ...apiKey,
        usage: resetAt <= now ? 0 : apiKey.usage,
        createdAt: apiKey.createdAt.toISOString(),
      })),
    },
    locale,
  );
}

export async function revokeApiKey(
  request: NextRequest,
  id: string,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) {
    throw new ApiError("Invalid API key ID.", "VALIDATION_ERROR", 400);
  }

  const revoked = await db.apiKey.updateMany({
    where: { id: parsedId.data, ownerId: user.id, active: true },
    data: { active: false },
  });
  if (revoked.count === 0) {
    throw new ApiError("API key not found.", "NOT_FOUND", 404);
  }
  return successResponse({ revoked: true }, locale);
}

export async function subscribeNotifications(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const input = await readJsonBody(request, notificationSchema);
  const type =
    input.type === "push" ? SubscriptionType.push : SubscriptionType.email;
  const endpoint = input.type === "push" ? input.endpoint : input.email;
  const existing = await db.subscription.findFirst({
    where: { userId: user.id, type, endpoint },
  });

  const subscription = existing
    ? await db.subscription.update({
        where: { id: existing.id },
        data:
          input.type === "push"
            ? {
                p256dh: input.p256dh,
                auth: input.auth,
                active: true,
              }
            : { email: input.email, active: true },
        select: {
          id: true,
          type: true,
          active: true,
          email: true,
          endpoint: true,
        },
      })
    : await db.subscription.create({
        data: {
          userId: user.id,
          type,
          endpoint,
          ...(input.type === "push"
            ? { p256dh: input.p256dh, auth: input.auth }
            : { email: input.email }),
        },
        select: {
          id: true,
          type: true,
          active: true,
          email: true,
          endpoint: true,
        },
      });

  return successResponse({ subscription }, locale, {
    status: existing ? 200 : 201,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function listNotificationSubscriptions(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const subscriptions = await db.subscription.findMany({
    where: {
      userId: user.id,
      active: true,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      email: true,
      endpoint: true,
      createdAt: true,
    },
  });
  return successResponse(
    {
      subscriptions: subscriptions.map(
        ({ id, type, email, endpoint, createdAt }) => ({
          id,
          type,
          email,
          endpoint,
          createdAt: createdAt.toISOString(),
        }),
      ),
    },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function unsubscribeNotification(
  request: NextRequest,
  id: string,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) {
    throw new ApiError("Invalid subscription ID.", "VALIDATION_ERROR", 400);
  }

  const result = await db.subscription.updateMany({
    where: {
      id: parsedId.data,
      userId: user.id,
      active: true,
    },
    data: { active: false },
  });
  if (result.count === 0) {
    throw new ApiError("Subscription not found.", "NOT_FOUND", 404);
  }
  return successResponse({ unsubscribed: true }, locale);
}
