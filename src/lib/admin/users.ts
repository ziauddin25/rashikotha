import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/src/lib/db";
import { ApiError } from "@/src/lib/api/http";
import { logAdminAction } from "./audit";
import type { AdminUser } from "./auth";

const DAY_MS = 24 * 60 * 60 * 1000;

export const userListQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    status: z.enum(["active", "deleted"]).optional(),
    verified: z.enum(["yes", "no"]).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const userActionSchema = z
  .object({ action: z.enum(["delete", "restore"]) })
  .strict();

function isoOrNull(value: Date | null) {
  return value ? value.toISOString() : null;
}

export async function getUserStats() {
  const now = Date.now();
  const todayStart = new Date(new Date().toISOString().slice(0, 10));
  const weekStart = new Date(now - 7 * DAY_MS);
  const monthStart = new Date(now - 30 * DAY_MS);
  const active7 = new Date(now - 7 * DAY_MS);
  const active30 = new Date(now - 30 * DAY_MS);

  const [
    total,
    today,
    week,
    month,
    active7d,
    active30d,
    neverLoggedIn,
    registrationsByDay,
  ] = await Promise.all([
    db.user.count({ where: { deletedAt: null } }),
    db.user.count({
      where: { deletedAt: null, createdAt: { gte: todayStart } },
    }),
    db.user.count({
      where: { deletedAt: null, createdAt: { gte: weekStart } },
    }),
    db.user.count({
      where: { deletedAt: null, createdAt: { gte: monthStart } },
    }),
    db.user.count({
      where: { deletedAt: null, lastLoginAt: { gte: active7 } },
    }),
    db.user.count({
      where: { deletedAt: null, lastLoginAt: { gte: active30 } },
    }),
    db.user.count({
      where: { deletedAt: null, lastLoginAt: null },
    }),
    db.user.groupBy({
      by: ["createdAt"],
      where: {
        deletedAt: null,
        createdAt: { gte: new Date(now - 30 * DAY_MS) },
      },
      _count: { _all: true },
    }),
  ]);

  const byDay = new Map<string, number>();
  for (const row of registrationsByDay) {
    const key = row.createdAt.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + row._count._all);
  }
  const series: { date: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now - i * DAY_MS).toISOString().slice(0, 10);
    series.push({ date, count: byDay.get(date) ?? 0 });
  }

  return {
    total,
    newToday: today,
    newThisWeek: week,
    newThisMonth: month,
    active7d,
    active30d,
    neverLoggedIn,
    registrations30d: series,
  };
}

export async function listUsers(query: z.infer<typeof userListQuerySchema>) {
  const where: Prisma.UserWhereInput = {};
  if (query.status === "deleted") where.deletedAt = { not: null };
  else where.deletedAt = null;
  if (query.verified === "yes") where.emailVerifiedAt = { not: null };
  if (query.verified === "no") where.emailVerifiedAt = null;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
      ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
    };
  }

  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: query.sort === "oldest" ? "asc" : "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        email: true,
        name: true,
        locale: true,
        deletedAt: true,
        createdAt: true,
        updatedAt: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        _count: { select: { apiKeys: true, subscriptions: true } },
      },
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      locale: row.locale,
      status: row.deletedAt ? "deleted" : "active",
      emailVerified: Boolean(row.emailVerifiedAt),
      createdAt: row.createdAt.toISOString(),
      lastLoginAt: isoOrNull(row.lastLoginAt),
      apiKeys: row._count.apiKeys,
      subscriptions: row._count.subscriptions,
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getUserDetail(id: string) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) {
    throw new ApiError("Invalid user id.", "VALIDATION_ERROR", 400);
  }
  const user = await db.user.findUnique({
    where: { id: parsed.data },
    select: {
      id: true,
      email: true,
      name: true,
      locale: true,
      deletedAt: true,
      createdAt: true,
      updatedAt: true,
      emailVerifiedAt: true,
      lastLoginAt: true,
      sessionVersion: true,
      _count: {
        select: {
          apiKeys: true,
          subscriptions: true,
          charts: true,
          accountTokens: true,
        },
      },
    },
  });
  if (!user) {
    throw new ApiError("User not found.", "NOT_FOUND", 404);
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    locale: user.locale,
    status: user.deletedAt ? "deleted" : "active",
    emailVerifiedAt: isoOrNull(user.emailVerifiedAt),
    lastLoginAt: isoOrNull(user.lastLoginAt),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    sessionVersion: user.sessionVersion,
    counts: {
      apiKeys: user._count.apiKeys,
      subscriptions: user._count.subscriptions,
      charts: user._count.charts,
      pendingTokens: user._count.accountTokens,
    },
  };
}

export async function setUserDeleted(
  admin: AdminUser,
  id: string,
  action: z.infer<typeof userActionSchema>["action"],
) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) {
    throw new ApiError("Invalid user id.", "VALIDATION_ERROR", 400);
  }
  const user = await db.user.findUnique({
    where: { id: parsed.data },
    select: { id: true, email: true, deletedAt: true, sessionVersion: true },
  });
  if (!user) {
    throw new ApiError("User not found.", "NOT_FOUND", 404);
  }
  if (user.id === admin.id) {
    throw new ApiError(
      "You cannot delete your own admin account.",
      "FORBIDDEN",
      403,
    );
  }
  const deleting = action === "delete";
  if (deleting === Boolean(user.deletedAt)) {
    return { id: user.id, status: user.deletedAt ? "deleted" : "active", unchanged: true };
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: deleting
      ? { deletedAt: new Date(), sessionVersion: user.sessionVersion + 1 }
      : { deletedAt: null },
    select: { id: true, deletedAt: true },
  });

  await logAdminAction({
    adminId: admin.id,
    action: deleting ? "user.delete" : "user.restore",
    entityType: "user",
    entityId: user.id,
    metadata: { email: user.email },
  });
  return {
    id: updated.id,
    status: updated.deletedAt ? "deleted" : "active",
    unchanged: false,
  };
}
