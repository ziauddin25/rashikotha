import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock("@/src/lib/db", () => ({
  db: {
    subscription: {
      create: mocks.create,
      findFirst: mocks.findFirst,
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

import {
  listNotificationSubscriptions,
  subscribeNotifications,
  unsubscribeNotification,
} from "@/src/lib/api/account";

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

describe("notification subscription routes", () => {
  it("lists only the signed-in user's active email addresses", async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: "subscription-1",
        type: "email",
        email: "reader@example.com",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        endpoint: "must-not-be-returned",
        p256dh: "must-not-be-returned",
      },
    ]);

    const response = await listNotificationSubscriptions(
      new NextRequest("https://rashikotha.test/api/v1/account/subscriptions"),
      "en",
    );
    const body = await response.json();

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.findMany).toHaveBeenCalledWith({
      where: {
        userId: owner.id,
        type: "email",
        email: { not: null },
        active: true,
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, type: true, email: true, createdAt: true },
    });
    expect(body.data.subscriptions).toEqual([
      {
        id: "subscription-1",
        type: "email",
        email: "reader@example.com",
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ]);
  });

  it("normalizes the email and saves a subscription for the signed-in user", async () => {
    mocks.findFirst.mockResolvedValue(null);
    mocks.create.mockResolvedValue({
      id: "subscription-1",
      type: "email",
      active: true,
      email: "reader@example.com",
    });

    const response = await subscribeNotifications(
      new NextRequest("https://rashikotha.test/api/v1/account/subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "email",
          email: "Reader@Example.com",
        }),
      }),
      "en",
    );

    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        userId: owner.id,
        type: "email",
        endpoint: "reader@example.com",
      },
    });
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          userId: owner.id,
          type: "email",
          endpoint: "reader@example.com",
          email: "reader@example.com",
        },
        select: { id: true, type: true, active: true, email: true },
      }),
    );
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      success: true,
      data: {
        subscription: {
          id: "subscription-1",
          type: "email",
          email: "reader@example.com",
        },
      },
    });
  });

  it("deactivates only an active email subscription owned by the user", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });

    const response = await unsubscribeNotification(
      new NextRequest(
        "https://rashikotha.test/api/v1/account/subscriptions/subscription-1",
        { method: "DELETE" },
      ),
      "subscription-1",
      "en",
    );

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        id: "subscription-1",
        userId: owner.id,
        type: "email",
        active: true,
      },
      data: { active: false },
    });
    expect(await response.json()).toMatchObject({
      success: true,
      data: { unsubscribed: true },
    });
  });

  it("returns not found for a subscription the user cannot deactivate", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      unsubscribeNotification(
        new NextRequest(
          "https://rashikotha.test/api/v1/account/subscriptions/other-user",
          { method: "DELETE" },
        ),
        "other-user",
        "en",
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});
