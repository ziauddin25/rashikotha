import { AccountTokenType } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { accountToken, transaction } = vi.hoisted(() => {
  const accountToken = {
    deleteMany: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    delete: vi.fn(),
  };
  return {
    accountToken,
    transaction: vi.fn(async (operations: unknown[]) => operations),
  };
});

vi.mock("@/src/lib/db", () => ({
  db: { accountToken, $transaction: transaction },
}));

import {
  consumeAccountToken,
  createAccountToken,
  hashAccountToken,
} from "@/src/lib/api/account-tokens";

describe("account tokens", () => {
  beforeEach(() => {
    accountToken.deleteMany.mockReset().mockResolvedValue({ count: 0 });
    accountToken.create.mockReset().mockResolvedValue({});
    accountToken.findUnique.mockReset();
    accountToken.delete.mockReset().mockResolvedValue({});
  });

  it("stores only a hash of a newly created token", async () => {
    const token = await createAccountToken(
      "user_1",
      AccountTokenType.email_verification,
      "new@example.com",
    );

    expect(token.length).toBeGreaterThan(20);
    const data = accountToken.create.mock.calls[0][0].data;
    expect(data.tokenHash).toBe(hashAccountToken(token));
    expect(data.tokenHash).not.toBe(token);
    expect(data.type).toBe(AccountTokenType.email_verification);
    expect(data.newEmail).toBe("new@example.com");
    expect(data.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("rejects an unknown token", async () => {
    accountToken.findUnique.mockResolvedValue(null);

    await expect(
      consumeAccountToken("raw-token", [AccountTokenType.email_verification]),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN", status: 400 });
  });

  it("rejects and removes an expired token", async () => {
    const record = {
      id: "token_1",
      userId: "user_1",
      type: AccountTokenType.password_reset,
      tokenHash: hashAccountToken("raw-token"),
      newEmail: null,
      expiresAt: new Date(Date.now() - 1000),
      createdAt: new Date(),
    };
    accountToken.findUnique.mockResolvedValue(record);

    await expect(
      consumeAccountToken("raw-token", [AccountTokenType.password_reset]),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN", status: 400 });
    expect(accountToken.delete).toHaveBeenCalledWith({
      where: { id: "token_1" },
    });
  });

  it("rejects a token used for the wrong purpose", async () => {
    const record = {
      id: "token_1",
      userId: "user_1",
      type: AccountTokenType.password_reset,
      tokenHash: hashAccountToken("raw-token"),
      newEmail: null,
      expiresAt: new Date(Date.now() + 1000),
      createdAt: new Date(),
    };
    accountToken.findUnique.mockResolvedValue(record);

    await expect(
      consumeAccountToken("raw-token", [AccountTokenType.email_verification]),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN", status: 400 });
  });

  it("consumes a valid token only once and clears siblings", async () => {
    const record = {
      id: "token_1",
      userId: "user_1",
      type: AccountTokenType.email_verification,
      tokenHash: hashAccountToken("raw-token"),
      newEmail: null,
      expiresAt: new Date(Date.now() + 1000),
      createdAt: new Date(),
    };
    accountToken.findUnique.mockResolvedValue(record);

    await expect(
      consumeAccountToken("raw-token", [AccountTokenType.email_verification]),
    ).resolves.toBe(record);
    expect(accountToken.delete).toHaveBeenCalledWith({
      where: { id: "token_1" },
    });
    expect(accountToken.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: "user_1",
        type: AccountTokenType.email_verification,
      },
    });
  });
});
