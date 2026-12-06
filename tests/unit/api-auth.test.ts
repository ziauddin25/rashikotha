import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("@/src/lib/db", () => ({
  db: { user: { findFirst } },
}));

import {
  createSessionToken,
  getAuthenticatedUser,
  SESSION_COOKIE,
} from "@/src/lib/api/auth";

const user = {
  id: "user_1",
  email: "person@example.com",
  name: "Person",
  locale: "bn" as const,
  emailVerifiedAt: null,
  sessionVersion: 2,
};

function requestWithToken(token?: string) {
  return new NextRequest("https://rashikotha.test/api/v1/account/me", {
    headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
  });
}

describe("account sessions", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", "0123456789abcdef0123456789abcdef");
    findFirst.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts a session token with the current session version", async () => {
    const token = await createSessionToken(user.id, user.sessionVersion);
    findFirst.mockResolvedValue(user);

    await expect(getAuthenticatedUser(requestWithToken(token))).resolves.toEqual(
      user,
    );
  });

  it("rejects a session after the account session version changes", async () => {
    const token = await createSessionToken(user.id, user.sessionVersion);
    findFirst.mockResolvedValue({ ...user, sessionVersion: 3 });

    await expect(
      getAuthenticatedUser(requestWithToken(token)),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
  });

  it("rejects a missing or malformed session token", async () => {
    await expect(
      getAuthenticatedUser(requestWithToken("not-a-token")),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    await expect(getAuthenticatedUser(requestWithToken())).rejects.toMatchObject(
      { code: "UNAUTHORIZED", status: 401 },
    );
  });
});
