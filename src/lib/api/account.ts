import { randomBytes } from "node:crypto";
import {
  AccountTokenType,
  ApiPlan,
  Locale,
  SubscriptionType,
} from "@prisma/client";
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
import {
  consumeAccountToken,
  createAccountToken,
} from "./account-tokens";
import { sendAccountEmail } from "./account-emails";
import { ApiError, readJsonBody, successResponse } from "./http";
import { enforceAuthRateLimit, hashApiKey } from "./rate-limit";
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
const tokenSchema = z.string().trim().min(20).max(256);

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

const verifyEmailSchema = z.object({ token: tokenSchema }).strict();
const forgotPasswordSchema = z.object({ email: emailSchema }).strict();
const resetPasswordSchema = z
  .object({ token: tokenSchema, password: passwordSchema })
  .strict();
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: passwordSchema,
  })
  .strict();
const changeEmailSchema = z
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

type PublicUser = {
  id: string;
  email: string;
  name: string | null;
  locale: Locale;
  emailVerifiedAt: Date | null;
};

function publicUser(user: PublicUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    locale: user.locale,
    emailVerifiedAt: user.emailVerifiedAt,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function registerAccount(request: NextRequest, locale: AppLocale) {
  assertAuthConfigured();
  const input = await readJsonBody(request, registerSchema);
  await enforceAuthRateLimit(request, "register", input.email);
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
    emailVerifiedAt: Date | null;
  };
  try {
    user = await db.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        locale: input.locale,
      },
      select: {
        id: true,
        email: true,
        name: true,
        locale: true,
        emailVerifiedAt: true,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        "An account with this email already exists.",
        "EMAIL_IN_USE",
        409,
      );
    }
    throw error;
  }

  let verificationSent = false;
  try {
    const token = await createAccountToken(
      user.id,
      AccountTokenType.email_verification,
    );
    verificationSent = await sendAccountEmail(
      "email_verification",
      user.email,
      token,
      input.locale,
    );
  } catch (error) {
    console.error("Unable to create the account verification email:", error);
  }

  const response = successResponse(
    { user: publicUser(user), verificationSent },
    locale,
    { status: 201 },
  );
  setSessionCookie(response, await createSessionToken(user.id));
  return response;
}

export async function loginAccount(request: NextRequest, locale: AppLocale) {
  assertAuthConfigured();
  const input = await readJsonBody(request, loginSchema);
  await enforceAuthRateLimit(request, "login", input.email);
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

  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const response = successResponse(
    { user: publicUser(user) },
    locale,
  );
  setSessionCookie(
    response,
    await createSessionToken(user.id, user.sessionVersion),
  );
  return response;
}

export function logoutAccount(locale: AppLocale) {
  const response = successResponse({ loggedOut: true }, locale);
  clearSessionCookie(response);
  return response;
}

export async function getProfile(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  return successResponse({ user: publicUser(user) }, locale);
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
    select: {
      id: true,
      email: true,
      name: true,
      locale: true,
      emailVerifiedAt: true,
    },
  });
  return successResponse({ user: publicUser(updated) }, locale);
}

export async function verifyEmail(request: NextRequest, locale: AppLocale) {
  await enforceAuthRateLimit(request, "verifyEmail");
  const input = await readJsonBody(request, verifyEmailSchema);
  const record = await consumeAccountToken(input.token, [
    AccountTokenType.email_verification,
    AccountTokenType.email_change,
  ]);

  if (record.type === AccountTokenType.email_verification) {
    const result = await db.user.updateMany({
      where: { id: record.userId, deletedAt: null },
      data: { emailVerifiedAt: new Date() },
    });
    if (result.count === 0) {
      throw new ApiError(
        "This link is invalid or has expired.",
        "INVALID_TOKEN",
        400,
      );
    }
    return successResponse(
      { verified: true, emailChanged: false },
      locale,
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const newEmail = record.newEmail;
  if (!newEmail) {
    throw new ApiError(
      "This link is invalid or has expired.",
      "INVALID_TOKEN",
      400,
    );
  }
  const existing = await db.user.findFirst({
    where: { email: newEmail, id: { not: record.userId } },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError(
      "That email address is already in use.",
      "EMAIL_IN_USE",
      409,
    );
  }

  let result;
  try {
    result = await db.user.updateMany({
      where: { id: record.userId, deletedAt: null },
      data: {
        email: newEmail,
        emailVerifiedAt: new Date(),
        sessionVersion: { increment: 1 },
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        "That email address is already in use.",
        "EMAIL_IN_USE",
        409,
      );
    }
    throw error;
  }
  if (result.count === 0) {
    throw new ApiError(
      "This link is invalid or has expired.",
      "INVALID_TOKEN",
      400,
    );
  }

  const response = successResponse(
    { verified: true, emailChanged: true, email: newEmail },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
  clearSessionCookie(response);
  return response;
}

export async function resendVerification(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  await enforceAuthRateLimit(request, "resendVerification", user.id);
  if (user.emailVerifiedAt) {
    return successResponse(
      { sent: false, alreadyVerified: true },
      locale,
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = await createAccountToken(
    user.id,
    AccountTokenType.email_verification,
  );
  const sent = await sendAccountEmail(
    "email_verification",
    user.email,
    token,
    locale,
  );
  return successResponse(
    { sent, alreadyVerified: false },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function requestPasswordReset(
  request: NextRequest,
  locale: AppLocale,
) {
  const input = await readJsonBody(request, forgotPasswordSchema);
  await enforceAuthRateLimit(request, "forgotPassword", input.email);
  const response = successResponse(
    { requested: true },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );

  try {
    const user = await db.user.findUnique({ where: { email: input.email } });
    if (!user || user.deletedAt) return response;
    const token = await createAccountToken(
      user.id,
      AccountTokenType.password_reset,
    );
    await sendAccountEmail("password_reset", user.email, token, locale);
  } catch (error) {
    console.error("Unable to create the password reset email:", error);
  }

  return response;
}

export async function resetPassword(request: NextRequest, locale: AppLocale) {
  await enforceAuthRateLimit(request, "resetPassword");
  const input = await readJsonBody(request, resetPasswordSchema);
  const record = await consumeAccountToken(input.token, [
    AccountTokenType.password_reset,
  ]);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const result = await db.user.updateMany({
    where: { id: record.userId, deletedAt: null },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  if (result.count === 0) {
    throw new ApiError(
      "This link is invalid or has expired.",
      "INVALID_TOKEN",
      400,
    );
  }

  const response = successResponse(
    { reset: true },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
  clearSessionCookie(response);
  return response;
}

export async function changePassword(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  await enforceAuthRateLimit(request, "changePassword", user.id);
  const input = await readJsonBody(request, changePasswordSchema);
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (
    !account ||
    !(await bcrypt.compare(input.currentPassword, account.passwordHash))
  ) {
    throw new ApiError(
      "Current password is incorrect.",
      "INVALID_CREDENTIALS",
      401,
    );
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  const updated = await db.user.update({
    where: { id: user.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
    select: { sessionVersion: true },
  });
  const response = successResponse({ changed: true }, locale, {
    headers: { "Cache-Control": "no-store" },
  });
  setSessionCookie(
    response,
    await createSessionToken(user.id, updated.sessionVersion),
  );
  return response;
}

export async function requestEmailChange(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  await enforceAuthRateLimit(request, "changeEmail", user.id);
  const input = await readJsonBody(request, changeEmailSchema);
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { email: true, passwordHash: true },
  });
  if (
    !account ||
    !(await bcrypt.compare(input.password, account.passwordHash))
  ) {
    throw new ApiError(
      "Current password is incorrect.",
      "INVALID_CREDENTIALS",
      401,
    );
  }
  if (input.email === account.email) {
    throw new ApiError(
      "This is already the email address on your account.",
      "EMAIL_UNCHANGED",
      400,
    );
  }
  const existing = await db.user.findFirst({
    where: { email: input.email, id: { not: user.id } },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError(
      "That email address is already in use.",
      "EMAIL_IN_USE",
      409,
    );
  }

  const token = await createAccountToken(
    user.id,
    AccountTokenType.email_change,
    input.email,
  );
  const sent = await sendAccountEmail(
    "email_change",
    input.email,
    token,
    locale,
  );
  return successResponse(
    { sent },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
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
        select: { id: true, type: true, active: true, email: true },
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
        select: { id: true, type: true, active: true, email: true },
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
      type: SubscriptionType.email,
      email: { not: null },
      active: true,
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, type: true, email: true, createdAt: true },
  });
  return successResponse(
    {
      subscriptions: subscriptions.map(({ id, type, email, createdAt }) => ({
        id,
        type,
        email,
        createdAt: createdAt.toISOString(),
      })),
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
      type: SubscriptionType.email,
      active: true,
    },
    data: { active: false },
  });
  if (result.count === 0) {
    throw new ApiError("Subscription not found.", "NOT_FOUND", 404);
  }
  return successResponse({ unsubscribed: true }, locale);
}
