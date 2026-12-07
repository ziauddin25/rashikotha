import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/src/lib/db";
import { ApiError } from "./http";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE = "rashikotha_session";
const sessionDurationSeconds = 60 * 60 * 24 * 7;

function authKey(): Uint8Array {
  const parsed = z.string().min(32).safeParse(process.env.AUTH_SECRET);
  if (!parsed.success) {
    throw new ApiError(
      "Authentication is not configured.",
      "AUTH_NOT_CONFIGURED",
      503,
    );
  }
  return new TextEncoder().encode(parsed.data);
}

export function assertAuthConfigured(): void {
  authKey();
}

export async function createSessionToken(
  userId: string,
  sessionVersion = 0,
): Promise<string> {
  return new SignJWT({ sub: userId, ver: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(authKey());
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationSeconds,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  locale: "bn" | "en" | "hi";
  emailVerifiedAt: Date | null;
  sessionVersion: number;
};

async function userFromSessionToken(
  token: string | undefined,
): Promise<SessionUser> {
  if (!token) {
    throw new ApiError("Authentication is required.", "UNAUTHORIZED", 401);
  }

  const key = authKey();
  let userId: string;
  let sessionVersion: number;
  try {
    const verified = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    if (typeof verified.payload.sub !== "string") {
      throw new Error("Session subject missing");
    }
    userId = verified.payload.sub;
    sessionVersion =
      typeof verified.payload.ver === "number" ? verified.payload.ver : 0;
  } catch {
    throw new ApiError("The session is invalid or expired.", "UNAUTHORIZED", 401);
  }

  const user = await db.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      name: true,
      locale: true,
      emailVerifiedAt: true,
      sessionVersion: true,
    },
  });
  if (!user || user.sessionVersion !== sessionVersion) {
    throw new ApiError("The session is invalid or expired.", "UNAUTHORIZED", 401);
  }
  return user;
}

export async function getAuthenticatedUser(
  request: NextRequest,
): Promise<SessionUser> {
  return userFromSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function getSessionUser(): Promise<SessionUser> {
  const store = await cookies();
  return userFromSessionToken(store.get(SESSION_COOKIE)?.value);
}
