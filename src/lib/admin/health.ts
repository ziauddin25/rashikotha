import { db } from "@/src/lib/db";
import { getRedis } from "@/src/lib/api/redis";
import { getDhakaDate } from "@/src/lib/i18n-format";

export type HealthStatus =
  | "operational"
  | "degraded"
  | "unavailable"
  | "not_configured"
  | "unknown";

export interface HealthCheck {
  name: string;
  status: HealthStatus;
  message: string;
  checkedAt: string;
}

function envFlag(name: string): boolean {
  return Boolean(process.env[name]?.trim());
}

async function checkDatabase(): Promise<HealthCheck> {
  const checkedAt = new Date().toISOString();
  try {
    await db.$queryRaw`SELECT 1`;
    return {
      name: "Database (PostgreSQL)",
      status: "operational",
      message: "Query succeeded.",
      checkedAt,
    };
  } catch {
    return {
      name: "Database (PostgreSQL)",
      status: "unavailable",
      message: "Database query failed.",
      checkedAt,
    };
  }
}

async function checkRedis(): Promise<HealthCheck> {
  const checkedAt = new Date().toISOString();
  const configured = Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
  if (!configured) {
    return {
      name: "Redis (Upstash)",
      status: "not_configured",
      message: "UPSTASH_REDIS_REST_URL/TOKEN are not set.",
      checkedAt,
    };
  }
  try {
    const client = getRedis();
    if (!client) {
      return {
        name: "Redis (Upstash)",
        status: "not_configured",
        message: "Redis client is unavailable.",
        checkedAt,
      };
    }
    await client.ping();
    return {
      name: "Redis (Upstash)",
      status: "operational",
      message: "Ping succeeded.",
      checkedAt,
    };
  } catch {
    return {
      name: "Redis (Upstash)",
      status: "unavailable",
      message: "Redis ping failed.",
      checkedAt,
    };
  }
}

function presenceCheck(
  name: string,
  envNames: string[],
  description: string,
): HealthCheck {
  const configured = envNames.every((envName) => envFlag(envName));
  return {
    name,
    status: configured ? "operational" : "not_configured",
    message: configured
      ? `${description} configured.`
      : `${envNames.join(" and ")} not set.`,
    checkedAt: new Date().toISOString(),
  };
}

async function checkGenerationPipeline(): Promise<HealthCheck> {
  const checkedAt = new Date().toISOString();
  try {
    const [lastLog, todayCoverage] = await Promise.all([
      db.generationLog.findFirst({
        orderBy: { createdAt: "desc" },
        select: { createdAt: true, status: true },
      }),
      db.horoscope.count({
        where: {
          period: "daily",
          startDate: new Date(`${getDhakaDate()}T00:00:00.000Z`),
          status: "published",
        },
      }),
    ]);
    const coverage = `${todayCoverage}/36 published today`;
    if (!lastLog) {
      return {
        name: "Generation pipeline",
        status: "degraded",
        message: `No generation logs found; ${coverage}.`,
        checkedAt,
      };
    }
    const recentFailure =
      lastLog.status === "failed" || lastLog.status === "rejected";
    return {
      name: "Generation pipeline",
      status: recentFailure ? "degraded" : "operational",
      message: `Last log ${lastLog.createdAt.toISOString()} (${lastLog.status}); ${coverage}.`,
      checkedAt,
    };
  } catch {
    return {
      name: "Generation pipeline",
      status: "unknown",
      message: "Health check query failed.",
      checkedAt,
    };
  }
}

export async function runHealthChecks(): Promise<{
  checks: HealthCheck[];
  environment: {
    nodeEnv: string;
    vercel: boolean;
    authSecret: boolean;
    cronSecret: boolean;
    adminUserId: boolean;
  };
}> {
  const [database, redis, generation] = await Promise.all([
    checkDatabase(),
    checkRedis(),
    checkGenerationPipeline(),
  ]);
  const checks: HealthCheck[] = [
    database,
    redis,
    generation,
    presenceCheck(
      "Gemini (writer)",
      ["GEMINI_API_KEY"],
      "Gemini API key",
    ),
    presenceCheck(
      "Anthropic (Jyotishi chat)",
      ["ANTHROPIC_API_KEY"],
      "Anthropic API key",
    ),
    presenceCheck(
      "Transactional email (Resend)",
      ["RESEND_API_KEY", "EMAIL_FROM"],
      "Resend email delivery",
    ),
    presenceCheck("Geocoding", ["GEOCODING_API_KEY"], "Geoapify key"),
    presenceCheck("Cron auth", ["CRON_SECRET"], "Cron secret"),
    presenceCheck("Session auth", ["AUTH_SECRET"], "Auth secret"),
    presenceCheck("Admin authorization", ["ADMIN_USER_ID"], "Admin user id"),
  ];
  return {
    checks,
    environment: {
      nodeEnv: process.env.NODE_ENV ?? "unknown",
      vercel: Boolean(process.env.VERCEL),
      authSecret: envFlag("AUTH_SECRET"),
      cronSecret: envFlag("CRON_SECRET"),
      adminUserId: envFlag("ADMIN_USER_ID"),
    },
  };
}
