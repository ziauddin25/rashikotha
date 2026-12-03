import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock("@/src/lib/db", () => ({
  db: {
    apiKey: {
      findMany: mocks.findMany,
      updateMany: mocks.updateMany,
    },
  },
}));

vi.mock("@/src/lib/api/auth", () => ({
  assertAuthConfigured: vi.fn(),
  clearSessionCookie: vi.fn(),
  createSessionToken: vi.fn(),
  getAuthenticatedUser: mocks.getAuthenticatedUser,
  setSessionCookie: vi.fn(),
}));

import { listApiKeys, revokeApiKey } from "@/src/lib/api/account";

const owner = {
  id: "user-1",
  email: "reader@example.com",
  name: null,
  locale: "en",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getAuthenticatedUser.mockResolvedValue(owner);
});

describe("API key account routes", () => {
  it("lists only active keys owned by the signed-in user without exposing hashes", async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: "key-1",
        dailyLimit: 100,
        usage: 8,
        resetAt: new Date("2099-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
      },
      {
        id: "key-2",
        dailyLimit: 100,
        usage: 20,
        resetAt: new Date("2026-12-01T00:00:00.000Z"),
        createdAt: new Date("2026-11-30T00:00:00.000Z"),
      },
    ]);

    const response = await listApiKeys(
      new NextRequest("https://rashikotha.test/api/v1/account/api-keys"),
      "en",
    );
    const body = await response.json();

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ownerId: owner.id, active: true },
      }),
    );
    expect(body).toMatchObject({
      success: true,
      data: {
        apiKeys: [
          {
            id: "key-1",
            dailyLimit: 100,
            usage: 8,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
          {
            id: "key-2",
            dailyLimit: 100,
            usage: 0,
            createdAt: "2026-11-30T00:00:00.000Z",
          },
        ],
      },
    });
    expect(body.data.apiKeys[0]).not.toHaveProperty("keyHash");
    expect(body.data.apiKeys[1].usage).toBe(0);
  });

  it("revoke only changes an active key belonging to the signed-in user", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });

    const response = await revokeApiKey(
      new NextRequest("https://rashikotha.test/api/v1/account/api-keys/key-1", {
        method: "DELETE",
      }),
      "key-1",
      "en",
    );

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "key-1", ownerId: owner.id, active: true },
      data: { active: false },
    });
    expect(await response.json()).toMatchObject({
      success: true,
      data: { revoked: true },
    });
  });

  it("returns not found when the key is not owned or is already inactive", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      revokeApiKey(
        new NextRequest(
          "https://rashikotha.test/api/v1/account/api-keys/key-2",
          {
            method: "DELETE",
          },
        ),
        "key-2",
        "en",
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});
