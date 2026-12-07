import { describe, expect, it, vi, beforeEach } from "vitest";

const userFindUnique = vi.fn();
const userUpdate = vi.fn();
const userCount = vi.fn();
const userFindMany = vi.fn();
const auditCreate = vi.fn();

vi.mock("@/src/lib/db", () => ({
  db: {
    user: {
      findUnique: (...a: unknown[]) => userFindUnique(...a),
      update: (...a: unknown[]) => userUpdate(...a),
      count: (...a: unknown[]) => userCount(...a),
      findMany: (...a: unknown[]) => userFindMany(...a),
      groupBy: vi.fn().mockResolvedValue([]),
    },
    adminAuditLog: { create: (...a: unknown[]) => auditCreate(...a) },
  },
}));

import {
  listUsers,
  setUserDeleted,
  userActionSchema,
  userListQuerySchema,
} from "@/src/lib/admin/users";
import {
  analyticsRangeSchema,
  analyticsStatus,
} from "@/src/lib/admin/analytics";

const admin = {
  id: "admin-1",
  email: "owner@example.com",
  name: "Owner",
  locale: "en" as const,
};

describe("user list query", () => {
  it("applies defaults and rejects bad input", () => {
    const parsed = userListQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.sort).toBe("newest");
    expect(userListQuerySchema.safeParse({ status: "banned" }).success).toBe(
      false,
    );
    expect(userActionSchema.safeParse({ action: "ban" }).success).toBe(false);
  });
});

describe("user mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auditCreate.mockResolvedValue({});
    userUpdate.mockImplementation(async ({ data }) => ({
      id: "u1",
      deletedAt: data.deletedAt ?? null,
    }));
  });

  it("refuses to delete the admin's own account", async () => {
    userFindUnique.mockResolvedValue({
      id: "admin-1",
      email: "owner@example.com",
      deletedAt: null,
      sessionVersion: 0,
    });
    await expect(
      setUserDeleted(admin, "admin-1", "delete"),
    ).rejects.toMatchObject({ status: 403 });
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it("soft-deletes a user, bumps sessionVersion, and audits", async () => {
    userFindUnique.mockResolvedValue({
      id: "u1",
      email: "user@example.com",
      deletedAt: null,
      sessionVersion: 3,
    });
    userUpdate.mockResolvedValue({ id: "u1", deletedAt: new Date() });
    const result = await setUserDeleted(admin, "u1", "delete");
    expect(result.status).toBe("deleted");
    const data = userUpdate.mock.calls[0][0].data;
    expect(data.deletedAt).toBeInstanceOf(Date);
    expect(data.sessionVersion).toBe(4);
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "user.delete",
        entityType: "user",
        entityId: "u1",
      }),
    });
  });

  it("restores a deleted user without touching sessionVersion", async () => {
    userFindUnique.mockResolvedValue({
      id: "u1",
      email: "user@example.com",
      deletedAt: new Date(),
      sessionVersion: 4,
    });
    userUpdate.mockResolvedValue({ id: "u1", deletedAt: null });
    const result = await setUserDeleted(admin, "u1", "restore");
    expect(result.status).toBe("active");
    const data = userUpdate.mock.calls[0][0].data;
    expect(data.deletedAt).toBeNull();
    expect(data.sessionVersion).toBeUndefined();
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "user.restore" }),
    });
  });

  it("is a no-op when state already matches", async () => {
    userFindUnique.mockResolvedValue({
      id: "u1",
      email: "user@example.com",
      deletedAt: null,
      sessionVersion: 0,
    });
    const result = await setUserDeleted(admin, "u1", "delete");
    // deletedAt null + action delete → not a no-op; use restore on active:
    expect(result.unchanged).toBe(false);
    userFindUnique.mockResolvedValue({
      id: "u1",
      email: "user@example.com",
      deletedAt: null,
      sessionVersion: 0,
    });
    const noop = await setUserDeleted(admin, "u1", "restore");
    expect(noop.unchanged).toBe(true);
  });
});

describe("user list privacy", () => {
  it("does not select passwordHash or tokens", async () => {
    userCount.mockResolvedValue(0);
    userFindMany.mockResolvedValue([]);
    await listUsers(userListQuerySchema.parse({}));
    const select = userFindMany.mock.calls[0][0].select;
    expect(select.passwordHash).toBeUndefined();
    expect(select.accountTokens).toBeUndefined();
  });
});

describe("analytics configuration", () => {
  const KEYS = ["GA4_PROPERTY_ID", "GA4_CLIENT_EMAIL", "GA4_PRIVATE_KEY"];
  beforeEach(() => {
    for (const key of KEYS) delete process.env[key];
  });

  it("reports not configured without credentials", () => {
    const status = analyticsStatus();
    expect(status.configured).toBe(false);
    expect(status.provider).toBe("none");
    expect(status.message).toContain("GA4_PROPERTY_ID");
  });

  it("reports configured when all credentials exist", () => {
    process.env.GA4_PROPERTY_ID = "123";
    process.env.GA4_CLIENT_EMAIL = "svc@example.iam.gserviceaccount.com";
    process.env.GA4_PRIVATE_KEY = "fake-key";
    const status = analyticsStatus();
    expect(status.configured).toBe(true);
    expect(status.provider).toBe("ga4");
  });
});

describe("analytics range validation", () => {
  it("accepts valid ranges and rejects inverted/oversized", () => {
    expect(
      analyticsRangeSchema.safeParse({ from: "2026-01-01", to: "2026-01-31" })
        .success,
    ).toBe(true);
    expect(
      analyticsRangeSchema.safeParse({ from: "2026-02-01", to: "2026-01-01" })
        .success,
    ).toBe(false);
    expect(
      analyticsRangeSchema.safeParse({ from: "2024-01-01", to: "2026-01-01" })
        .success,
    ).toBe(false);
  });
});
