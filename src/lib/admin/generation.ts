import { z } from "zod";
import { HoroscopePeriod, Locale, Prisma } from "@prisma/client";
import { db } from "@/src/lib/db";
import { generateHoroscopesForDate } from "@/src/lib/ai/generate";
import { getWriterModel } from "@/src/lib/ai/client";
import { invalidateHoroscopeDate } from "./cache";
import { logAdminAction } from "./audit";
import type { AdminUser } from "./auth";

export const generationRunSchema = z
  .object({
    period: z.enum(["daily", "weekly", "monthly", "yearly"]),
    startDate: z.iso.date().optional(),
    force: z.boolean().default(false),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.startDate || value.period === "daily") return;
    const [year, month, day] = value.startDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
      (value.period === "weekly" &&
        date.getUTCDay() === 1 &&
        date.toISOString().slice(0, 10) === value.startDate) ||
      (value.period === "monthly" && day === 1) ||
      (value.period === "yearly" &&
        ((month === 1 && day === 1) || (month === 4 && day === 14)));
    if (!valid) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message:
          "startDate must match the period anchor: Monday for weekly, the 1st for monthly, Jan 1 or Apr 14 for yearly.",
      });
    }
  });

export const generationLogsQuerySchema = z
  .object({
    status: z.string().trim().max(40).optional(),
    kind: z.string().trim().max(40).optional(),
    locale: z.enum(["bn", "en", "hi"]).optional(),
    model: z.string().trim().max(120).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  })
  .strict();

export async function listGenerationLogs(
  query: z.infer<typeof generationLogsQuerySchema>,
) {
  const where: Prisma.GenerationLogWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.kind) where.kind = query.kind;
  if (query.locale) where.locale = query.locale as Locale;
  if (query.model) where.model = { contains: query.model, mode: "insensitive" };
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
      ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
    };
  }

  const [total, rows] = await Promise.all([
    db.generationLog.count({ where }),
    db.generationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      locale: row.locale,
      model: row.model,
      tokens: row.tokens,
      retries: row.retries,
      status: row.status,
      details: row.details,
      createdAt: row.createdAt.toISOString(),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

function envPresence(name: string): boolean {
  return Boolean(process.env[name]?.trim());
}

export function generationConfig() {
  let writerModel: string | null = null;
  try {
    writerModel = getWriterModel();
  } catch {
    writerModel = null;
  }
  return {
    writerModel,
    chatModel: process.env.AI_MODEL_CHAT?.trim() || null,
    environment: {
      geminiApiKey: envPresence("GEMINI_API_KEY"),
      anthropicApiKey: envPresence("ANTHROPIC_API_KEY"),
      redis: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
      ),
      cronSecret: envPresence("CRON_SECRET"),
    },
  };
}

export async function runGeneration(
  admin: AdminUser,
  input: z.infer<typeof generationRunSchema>,
) {
  const period = input.period as HoroscopePeriod;
  const startDate =
    input.startDate ??
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

  try {
    const result = await generateHoroscopesForDate(period, startDate, {
      force: input.force,
    });
    await invalidateHoroscopeDate({ period, startDate: result.startDate });
    await logAdminAction({
      adminId: admin.id,
      action: "generation.run",
      entityType: "generation",
      entityId: `${period}:${result.startDate}`,
      metadata: {
        period,
        startDate: result.startDate,
        force: input.force,
        generated: result.generated,
        skipped: result.skipped,
        failed: result.failed,
      },
    });
    return result;
  } catch (error) {
    await logAdminAction({
      adminId: admin.id,
      action: "generation.run",
      entityType: "generation",
      entityId: `${period}:${startDate}`,
      status: "failure",
      metadata: {
        period,
        startDate,
        force: input.force,
        error: error instanceof Error ? error.message.slice(0, 500) : "unknown",
      },
    });
    throw error;
  }
}
