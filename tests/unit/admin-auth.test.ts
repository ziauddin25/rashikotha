import { describe, expect, it, vi, beforeEach } from "vitest";

const getAuthenticatedUser = vi.fn();
vi.mock("@/src/lib/api/auth", () => ({
  getAuthenticatedUser: (...args: unknown[]) => getAuthenticatedUser(...args),
  getSessionUser: vi.fn(),
}));

const auditCreate = vi.fn();
vi.mock("@/src/lib/db", () => ({
  db: {
    adminAuditLog: { create: (...args: unknown[]) => auditCreate(...args) },
  },
}));

import { requireAdminApi, adminUserId } from "@/src/lib/admin/auth";
import { logAdminAction } from "@/src/lib/admin/audit";
import {
  horoscopeListQuerySchema,
  horoscopeEditSchema,
  horoscopeStatusActionSchema,
} from "@/src/lib/admin/horoscopes";
import { ApiError } from "@/src/lib/api/http";

function fakeRequest() {
  return new Request("http://localhost/api/admin/overview") as never;
}

describe("admin authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.ADMIN_USER_ID;
  });

  it("reports no configured admin id", () => {
    expect(adminUserId()).toBeNull();
    process.env.ADMIN_USER_ID = " admin-1 ";
    expect(adminUserId()).toBe("admin-1");
  });

  it("denies API access when ADMIN_USER_ID is not configured", async () => {
    getAuthenticatedUser.mockResolvedValue({
      id: "u1",
      email: "a@b.c",
      name: null,
      locale: "en",
    });
    await expect(requireAdminApi(fakeRequest())).rejects.toMatchObject({
      code: "ADMIN_NOT_CONFIGURED",
      status: 503,
    });
  });

  it("rejects a session whose user id does not match ADMIN_USER_ID", async () => {
    process.env.ADMIN_USER_ID = "admin-1";
    getAuthenticatedUser.mockResolvedValue({
      id: "other-user",
      email: "a@b.c",
      name: null,
      locale: "en",
    });
    const error = await requireAdminApi(fakeRequest()).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("propagates unauthenticated errors", async () => {
    process.env.ADMIN_USER_ID = "admin-1";
    getAuthenticatedUser.mockRejectedValue(
      new ApiError("Sign in required.", "UNAUTHORIZED", 401),
    );
    await expect(requireAdminApi(fakeRequest())).rejects.toMatchObject({
      status: 401,
    });
  });

  it("allows the matching admin user", async () => {
    process.env.ADMIN_USER_ID = "admin-1";
    getAuthenticatedUser.mockResolvedValue({
      id: "admin-1",
      email: "owner@example.com",
      name: "Owner",
      locale: "bn",
    });
    const admin = await requireAdminApi(fakeRequest());
    expect(admin).toEqual({
      id: "admin-1",
      email: "owner@example.com",
      name: "Owner",
      locale: "bn",
    });
  });
});

describe("admin audit logging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("writes an audit row with safe defaults", async () => {
    auditCreate.mockResolvedValue({});
    await logAdminAction({
      adminId: "admin-1",
      action: "horoscope.publish",
      entityType: "horoscope",
      entityId: "h1",
    });
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        adminId: "admin-1",
        action: "horoscope.publish",
        entityType: "horoscope",
        entityId: "h1",
        status: "success",
      }),
    });
  });

  it("swallows database failures so mutations still succeed", async () => {
    auditCreate.mockRejectedValue(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      logAdminAction({ adminId: "a", action: "x" }),
    ).resolves.toBeUndefined();
    spy.mockRestore();
  });
});

describe("horoscope admin schemas", () => {
  it("parses list query with defaults", () => {
    const parsed = horoscopeListQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(20);
  });

  it("rejects invalid period in list query", () => {
    expect(
      horoscopeListQuerySchema.safeParse({ period: "hourly" }).success,
    ).toBe(false);
  });

  it("requires at least one field for edits", () => {
    expect(horoscopeEditSchema.safeParse({}).success).toBe(false);
    expect(
      horoscopeEditSchema.safeParse({
        summary: "This summary is long enough to pass validation.",
      }).success,
    ).toBe(true);
  });

  it("only allows publish/unpublish status actions", () => {
    expect(
      horoscopeStatusActionSchema.safeParse({ action: "publish" }).success,
    ).toBe(true);
    expect(
      horoscopeStatusActionSchema.safeParse({ action: "delete" }).success,
    ).toBe(false);
  });
});
