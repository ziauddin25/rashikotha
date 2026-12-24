import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();
const update = vi.fn();
const compare = vi.fn();
const getRedis = vi.fn();

vi.mock("@/src/lib/db", () => ({
  db: { user: { findUnique: (...args: unknown[]) => findUnique(...args), update: (...args: unknown[]) => update(...args) } },
}));

vi.mock("bcryptjs", () => ({
  default: { compare: (...args: unknown[]) => compare(...args) },
}));

vi.mock("@/src/lib/api/redis", () => ({
  getRedis: (...args: unknown[]) => getRedis(...args),
  getCached: vi.fn(),
}));

import { adminLogin } from "@/src/lib/admin/login";
import { handleApiError } from "@/src/lib/api/http";

function loginRequest(email: string) {
  return new NextRequest("http://localhost/api/admin/login?lang=en", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-password" }),
  });
}

const adminUser = {
  id: "admin-1",
  email: "owner@example.com",
  name: "Owner",
  locale: "en",
  passwordHash: "hashed-password",
  sessionVersion: 0,
  deletedAt: null,
};

describe("admin login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "test-secret-with-at-least-32-characters-long");
    vi.stubEnv("ADMIN_USER_ID", "admin-1");
    vi.stubEnv("NODE_ENV", "production");
    getRedis.mockImplementation(() => {
      throw new Error("Upstash Redis is required in production API configuration.");
    });
    findUnique.mockResolvedValue(adminUser);
    update.mockResolvedValue({});
    compare.mockResolvedValue(true);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reports missing ADMIN_USER_ID before querying the database", async () => {
    vi.stubEnv("ADMIN_USER_ID", "");
    const error = await adminLogin(loginRequest("owner@example.com")).catch(
      (cause) => cause,
    );
    expect(error).toMatchObject({
      code: "ADMIN_NOT_CONFIGURED",
      status: 503,
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("signs in with local rate limiting when Redis is unavailable in production", async () => {
    const response = await adminLogin(loginRequest("redis-down@example.com"));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("rashikotha_session=");
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: { user: { id: "admin-1", email: "owner@example.com" } },
    });
    expect(getRedis).toHaveBeenCalled();
  });

  it("returns a clear 503 when the database cannot be reached", async () => {
    findUnique.mockRejectedValue(
      new Prisma.PrismaClientInitializationError(
        "Can't reach database server at `db.example:5432`",
        "P1001",
      ),
    );
    const error = await adminLogin(loginRequest("db-down@example.com")).catch(
      (cause) => cause,
    );
    const response = handleApiError(error);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "The service is temporarily unavailable. Please try again shortly.",
      },
    });
  });
});
