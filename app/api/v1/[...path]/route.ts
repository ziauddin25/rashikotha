import type { NextRequest } from "next/server";
import {
  changePassword,
  createApiKey,
  deleteAccount,
  getProfile,
  listApiKeys,
  listNotificationSubscriptions,
  loginAccount,
  logoutAccount,
  registerAccount,
  requestEmailChange,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  revokeApiKey,
  subscribeNotifications,
  unsubscribeNotification,
  updateProfile,
  verifyEmail,
} from "@/src/lib/api/account";
import { getApiLocale, handleApiError } from "@/src/lib/api/http";
import { handlePublicApi } from "@/src/lib/api/public";
import {
  createKundli,
  getPersonalHoroscope,
  streamJyotishiChat,
} from "@/src/lib/api/protected";
import {
  authenticateApiKey,
  enforceRequestLimit,
} from "@/src/lib/api/rate-limit";
import { successResponse } from "@/src/lib/api/http";

type RouteContext = { params: Promise<{ path: string[] }> };

async function dispatch(request: NextRequest, path: string[]) {
  const locale = getApiLocale(request);

  if (path.length === 1 && path[0] === "health" && request.method === "GET") {
    return successResponse({ status: "ok" }, locale);
  }

  const apiKey = await authenticateApiKey(request);
  await enforceRequestLimit(request, apiKey);

  if (path.length === 2 && path[0] === "account") {
    if (path[1] === "register" && request.method === "POST") {
      return registerAccount(request, locale);
    }
    if (path[1] === "login" && request.method === "POST") {
      return loginAccount(request, locale);
    }
    if (path[1] === "logout" && request.method === "POST") {
      return logoutAccount(locale);
    }
    if (path[1] === "verify-email" && request.method === "POST") {
      return verifyEmail(request, locale);
    }
    if (path[1] === "resend-verification" && request.method === "POST") {
      return resendVerification(request, locale);
    }
    if (path[1] === "forgot-password" && request.method === "POST") {
      return requestPasswordReset(request, locale);
    }
    if (path[1] === "reset-password" && request.method === "POST") {
      return resetPassword(request, locale);
    }
    if (path[1] === "change-password" && request.method === "POST") {
      return changePassword(request, locale);
    }
    if (path[1] === "change-email" && request.method === "POST") {
      return requestEmailChange(request, locale);
    }
  }

  if (path.length === 2 && path[0] === "account" && path[1] === "me") {
    if (request.method === "GET") return getProfile(request, locale);
    if (request.method === "PATCH") return updateProfile(request, locale);
    if (request.method === "DELETE") return deleteAccount(request, locale);
  }
  if (path.length === 2 && path[0] === "account" && path[1] === "api-keys") {
    if (request.method === "GET") return listApiKeys(request, locale);
    if (request.method === "POST") return createApiKey(request, locale);
  }
  if (
    path.length === 3 &&
    path[0] === "account" &&
    path[1] === "api-keys" &&
    request.method === "DELETE"
  ) {
    return revokeApiKey(request, path[2], locale);
  }
  if (
    path.length === 2 &&
    path[0] === "account" &&
    path[1] === "subscriptions"
  ) {
    if (request.method === "GET") {
      return listNotificationSubscriptions(request, locale);
    }
    if (request.method === "POST") {
      return subscribeNotifications(request, locale);
    }
  }
  if (
    path.length === 3 &&
    path[0] === "account" &&
    path[1] === "subscriptions" &&
    request.method === "DELETE"
  ) {
    return unsubscribeNotification(request, path[2], locale);
  }
  if (
    path.length === 2 &&
    path[0] === "horoscope" &&
    path[1] === "personal" &&
    request.method === "POST"
  ) {
    return getPersonalHoroscope(request, locale);
  }
  if (path.length === 1 && path[0] === "kundli" && request.method === "POST") {
    return createKundli(request, locale);
  }
  if (
    path.length === 2 &&
    path[0] === "jyotishi" &&
    path[1] === "chat" &&
    request.method === "POST"
  ) {
    return streamJyotishiChat(request, locale);
  }

  return handlePublicApi(request, path, locale);
}

async function handleRequest(request: NextRequest, context: RouteContext) {
  try {
    const { path } = await context.params;
    return await dispatch(request, path);
  } catch (error) {
    return handleApiError(error);
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}
