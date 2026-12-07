import { HoroscopePeriod, HoroscopeStatus } from "@prisma/client";
import { zodiacSigns } from "@/src/constants/signs";
import { db } from "@/src/lib/db";
import { getDhakaDate } from "@/src/lib/i18n-format";
import { runHealthChecks } from "./health";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function getAdminOverview() {
  const today = getDhakaDate();
  const todayStart = new Date(`${today}T00:00:00.000Z`);
  const since24h = new Date(Date.now() - DAY_MS);

  const [
    signCount,
    horoscopeTotal,
    horoscopeByStatus,
    horoscopeByPeriod,
    todayCoverage,
    recentGenerations,
    generationCounts24h,
    lastGeneration,
    recentActivity,
    health,
  ] = await Promise.all([
    db.sign.count(),
    db.horoscope.count(),
    db.horoscope.groupBy({ by: ["status"], _count: { _all: true } }),
    db.horoscope.groupBy({ by: ["period"], _count: { _all: true } }),
    db.horoscope.count({
      where: {
        period: HoroscopePeriod.daily,
        startDate: todayStart,
        status: HoroscopeStatus.published,
      },
    }),
    db.generationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        kind: true,
        locale: true,
        model: true,
        status: true,
        tokens: true,
        retries: true,
        createdAt: true,
      },
    }),
    db.generationLog.groupBy({
      by: ["status"],
      where: { createdAt: { gte: since24h } },
      _count: { _all: true },
    }),
    db.generationLog.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true, status: true, model: true },
    }),
    db.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        status: true,
        createdAt: true,
      },
    }),
    runHealthChecks(),
  ]);

  const statusCounts = Object.fromEntries(
    horoscopeByStatus.map((row) => [row.status, row._count._all]),
  );
  const periodCounts = Object.fromEntries(
    horoscopeByPeriod.map((row) => [row.period, row._count._all]),
  );
  const genCounts = Object.fromEntries(
    generationCounts24h.map((row) => [row.status, row._count._all]),
  );

  return {
    date: today,
    signs: { total: signCount, expected: zodiacSigns.length },
    horoscopes: {
      total: horoscopeTotal,
      published: statusCounts.published ?? 0,
      draft: statusCounts.draft ?? 0,
      archived: statusCounts.archived ?? 0,
      byPeriod: periodCounts,
    },
    today: {
      date: today,
      publishedDaily: todayCoverage,
      expectedDaily: zodiacSigns.length * 3,
    },
    generation: {
      last: lastGeneration
        ? {
            createdAt: lastGeneration.createdAt.toISOString(),
            status: lastGeneration.status,
            model: lastGeneration.model,
          }
        : null,
      last24h: genCounts,
      recent: recentGenerations.map((row) => ({
        id: row.id,
        kind: row.kind,
        locale: row.locale,
        model: row.model,
        status: row.status,
        tokens: row.tokens,
        retries: row.retries,
        createdAt: row.createdAt.toISOString(),
      })),
    },
    activity: recentActivity.map((row) => ({
      id: row.id,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    })),
    health: health.checks.map((check) => ({
      name: check.name,
      status: check.status,
      message: check.message,
    })),
  };
}
