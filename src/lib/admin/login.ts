import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/src/lib/db";
import {
  assertAuthConfigured,
  createSessionToken,
  setSessionCookie,
} from "@/src/lib/api/auth";
import { enforceAuthRateLimit } from "@/src/lib/api/rate-limit";
import {
  ApiError,
  readJsonBody,
  successResponse,
} from "@/src/lib/api/http";
import { adminUserId } from "./auth";
import type { NextRequest } from "next/server";

const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
    password: z.string().min(1).max(72),
  })
  .strict();

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function adminLogin(request: NextRequest) {
  assertAuthConfigured();
  const expected = adminUserId();
  if (!expected) {
    throw new ApiError(
      "Admin access is not configured.",
      "ADMIN_NOT_CONFIGURED",
      503,
    );
  }

  const input = await readJsonBody(request, loginSchema);
  await enforceAuthRateLimit(request, "login", input.email);

  const user = await db.user.findUnique({ where: { email: input.email } });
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

  if (user.id !== expected) {
    throw new ApiError(
      "This account is not authorized for admin access.",
      "FORBIDDEN",
      403,
    );
  }

  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const response = successResponse(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        locale: user.locale,
      },
    },
    "en",
    { headers: NO_STORE },
  );
  setSessionCookie(
    response,
    await createSessionToken(user.id, user.sessionVersion),
  );
  return response;
}
