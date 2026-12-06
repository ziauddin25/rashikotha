import { createHash, randomBytes } from "node:crypto";
import { AccountTokenType } from "@prisma/client";
import { db } from "@/src/lib/db";
import { ApiError } from "./http";

const tokenTtlMs: Record<AccountTokenType, number> = {
  [AccountTokenType.email_verification]: 24 * 60 * 60 * 1000,
  [AccountTokenType.password_reset]: 60 * 60 * 1000,
  [AccountTokenType.email_change]: 24 * 60 * 60 * 1000,
};

export function hashAccountToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAccountToken(
  userId: string,
  type: AccountTokenType,
  newEmail?: string,
): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + tokenTtlMs[type]);

  await db.$transaction([
    db.accountToken.deleteMany({ where: { userId, type } }),
    db.accountToken.create({
      data: {
        userId,
        type,
        tokenHash: hashAccountToken(token),
        newEmail: newEmail ?? null,
        expiresAt,
      },
    }),
  ]);

  return token;
}

export async function consumeAccountToken(
  token: string,
  allowedTypes: AccountTokenType[],
) {
  const record = await db.accountToken.findUnique({
    where: { tokenHash: hashAccountToken(token) },
  });

  if (
    !record ||
    !allowedTypes.includes(record.type) ||
    record.expiresAt.getTime() <= Date.now()
  ) {
    if (record) {
      await db.accountToken
        .delete({ where: { id: record.id } })
        .catch(() => undefined);
    }
    throw new ApiError(
      "This link is invalid or has expired.",
      "INVALID_TOKEN",
      400,
    );
  }

  try {
    await db.accountToken.delete({ where: { id: record.id } });
  } catch {
    throw new ApiError(
      "This link is invalid or has expired.",
      "INVALID_TOKEN",
      400,
    );
  }
  await db.accountToken.deleteMany({
    where: { userId: record.userId, type: record.type },
  });

  return record;
}
