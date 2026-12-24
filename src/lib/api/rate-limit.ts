import { createHash } from "node:crypto";
import { ApiPlan } from "@prisma/client";
import { Ratelimit } from "@upstash/ratelimit";
import { db } from "@/src/lib/db";
import { ApiError, clientIp } from "./http";
import { getRedis } from "./redis";
import type { NextRequest } from "next/server";

interface LocalBucket {
  count: number;
  expiresAt: number;
}

const localBuckets = new Map<string, LocalBucket>();
const limiters = new Map<string, Ratelimit>();

function consumeLocal(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  let bucket = localBuckets.get(key);
  if (!bucket || bucket.expiresAt <= now) {
    bucket = { count: 0, expiresAt: now + windowMs };
    localBuckets.set(key, bucket);
  }

  if (localBuckets.size > 10_000) {
    for (const [bucketKey, value] of localBuckets) {
      if (value.expiresAt <= now) localBuckets.delete(bucketKey);
    }
  }

  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}

function getLimiter(
  name: string,
  limit: number,
  window: `${number} m` | `${number} d`,
): Ratelimit | null {
  try {
    const redis = getRedis();
    if (!redis) return null;

    const key = `${name}:${limit}:${window}`;
    let limiter = limiters.get(key);
    if (!limiter) {
      limiter = new Ratelimit({
        redis,
        limiter: window.endsWith(" d")
          ? Ratelimit.fixedWindow(limit, window)
          : Ratelimit.slidingWindow(limit, window),
        prefix: "rashikotha:api",
        analytics: true,
      });
      limiters.set(key, limiter);
    }
    return limiter;
  } catch (error) {
    console.error("Rate limiter Redis unavailable, using local buckets:", error);
    return null;
  }
}

const authLimits = {
  register: 5,
  login: 10,
  forgotPassword: 5,
  resetPassword: 10,
  verifyEmail: 10,
  resendVerification: 3,
  changePassword: 5,
  changeEmail: 3,
} as const;

export type AuthRateLimitAction = keyof typeof authLimits;

async function enforceBucket(
  name: string,
  key: string,
  limit: number,
  window: `${number} m` | `${number} d`,
  windowMs: number,
): Promise<void> {
  const limiter = getLimiter(name, limit, window);
  if (!limiter) {
    if (!consumeLocal(key, limit, windowMs)) {
      throw new ApiError(
        "Too many attempts. Please wait a moment and try again.",
        "RATE_LIMITED",
        429,
      );
    }
    return;
  }

  let result;
  try {
    result = await limiter.limit(key);
  } catch (error) {
    console.error("Rate limiter request failed, using local bucket:", error);
    if (!consumeLocal(`fallback:${key}`, limit, windowMs)) {
      throw new ApiError(
        "Too many attempts. Please wait a moment and try again.",
        "RATE_LIMITED",
        429,
      );
    }
    return;
  }
  if (!result.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((result.reset - Date.now()) / 1000),
    );
    throw new ApiError(
      "Too many attempts. Please wait a moment and try again.",
      "RATE_LIMITED",
      429,
      { "Retry-After": String(retryAfter) },
    );
  }
}

export async function enforceAuthRateLimit(
  request: NextRequest,
  action: AuthRateLimitAction,
  identifier?: string,
): Promise<void> {
  const ip = clientIp(request);
  const limit = authLimits[action];
  await enforceBucket(
    `auth-ip:${action}`,
    `auth:${action}:ip:${ip}`,
    Math.max(limit * 4, 20),
    "15 m",
    900_000,
  );
  if (identifier) {
    await enforceBucket(
      `auth-id:${action}`,
      `auth:${action}:id:${identifier.toLowerCase()}`,
      limit,
      "15 m",
      900_000,
    );
  }
}

export async function enforceRequestLimit(
  request: NextRequest,
  apiKeyRecord?: {
    id: string;
    keyHash: string;
    ownerId: string;
    plan: ApiPlan;
    dailyLimit: number;
  },
): Promise<void> {
  if (apiKeyRecord) {
    const limiter = getLimiter(
      `key:${apiKeyRecord.keyHash}`,
      apiKeyRecord.dailyLimit,
      "1 d",
    );
    if (!limiter) {
      if (
        !consumeLocal(
          `api-key:${apiKeyRecord.id}`,
          apiKeyRecord.dailyLimit,
          86_400_000,
        )
      ) {
        throw new ApiError(
          "API key daily request limit exceeded.",
          "RATE_LIMITED",
          429,
        );
      }
      return;
    }

    const result = await limiter.limit(apiKeyRecord.keyHash);
    if (!result.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((result.reset - Date.now()) / 1000),
      );
      throw new ApiError(
        "API key daily request limit exceeded.",
        "RATE_LIMITED",
        429,
        { "Retry-After": String(retryAfter) },
      );
    }
    await db.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: { usage: { increment: 1 }, resetAt: new Date(result.reset) },
    });
    return;
  }

  const ip = clientIp(request);
  const limiter = getLimiter("ip", 60, "1 m");
  if (!limiter) {
    if (!consumeLocal(`ip:${ip}`, 60, 60_000)) {
      throw new ApiError(
        "Too many requests. Try again shortly.",
        "RATE_LIMITED",
        429,
      );
    }
    return;
  }

  const result = await limiter.limit(ip);
  if (!result.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((result.reset - Date.now()) / 1000),
    );
    throw new ApiError(
      "Too many requests. Try again shortly.",
      "RATE_LIMITED",
      429,
      { "Retry-After": String(retryAfter) },
    );
  }
}

export async function enforceChatDailyLimit(userId: string): Promise<void> {
  const limiter = getLimiter("chat-user", 20, "1 d");
  if (!limiter) {
    if (!consumeLocal(`chat-user:${userId}`, 20, 86_400_000)) {
      throw new ApiError(
        "Daily Jyotishi chat limit reached.",
        "RATE_LIMITED",
        429,
      );
    }
    return;
  }

  const result = await limiter.limit(userId);
  if (!result.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((result.reset - Date.now()) / 1000),
    );
    throw new ApiError(
      "Daily Jyotishi chat limit reached.",
      "RATE_LIMITED",
      429,
      { "Retry-After": String(retryAfter) },
    );
  }
}

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export async function authenticateApiKey(
  request: NextRequest,
): Promise<NonNullable<Parameters<typeof enforceRequestLimit>[1]> | undefined> {
  const supplied = request.headers.get("x-api-key");
  if (!supplied) return undefined;
  if (!/^rashi_live_[A-Za-z0-9_-]{40,}$/.test(supplied)) {
    throw new ApiError("The API key is invalid.", "INVALID_API_KEY", 401);
  }

  const keyHash = hashApiKey(supplied);
  const record = await db.apiKey.findFirst({
    where: { keyHash, active: true },
    select: {
      id: true,
      keyHash: true,
      ownerId: true,
      plan: true,
      dailyLimit: true,
      resetAt: true,
    },
  });
  if (!record) {
    throw new ApiError("The API key is invalid.", "INVALID_API_KEY", 401);
  }

  if (record.resetAt <= new Date()) {
    await db.apiKey.update({
      where: { id: record.id },
      data: { usage: 0, resetAt: new Date(Date.now() + 86_400_000) },
    });
  }
  return record;
}
