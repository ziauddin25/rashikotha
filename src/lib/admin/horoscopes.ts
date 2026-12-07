import {
  HoroscopePeriod,
  HoroscopeStatus,
  Locale,
  Prisma,
} from "@prisma/client";
import { z } from "zod";
import { horoscopeSchema, storedPeriodContentSchema } from "@/src/lib/ai/schemas";
import { db } from "@/src/lib/db";
import { ApiError } from "@/src/lib/api/http";
import {
  invalidateHoroscopeRecord,
} from "./cache";
import { logAdminAction } from "./audit";
import type { AdminUser } from "./auth";

const periodSchema = z.enum(["daily", "weekly", "monthly", "yearly"]);
const localeSchema = z.enum(["bn", "en", "hi"]);
const statusSchema = z.enum(["draft", "published", "archived"]);
const dateSchema = z.iso.date();

export const horoscopeListQuerySchema = z
  .object({
    sign: z.string().regex(/^[a-z]+$/).optional(),
    locale: localeSchema.optional(),
    period: periodSchema.optional(),
    status: statusSchema.optional(),
    date: dateSchema.optional(),
    q: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const horoscopeEditSchema = horoscopeSchema
  .omit({
    ratings: true,
    weekly: true,
    monthly: true,
    yearly: true,
  })
  .partial()
  .extend({
    content: storedPeriodContentSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const horoscopeStatusActionSchema = z
  .object({ action: z.enum(["publish", "unpublish"]) })
  .strict();

function startDateForFilter(
  period: z.infer<typeof periodSchema> | undefined,
  date: string,
): string {
  if (!period || period === "daily") return date;
  if (period === "monthly") return `${date.slice(0, 7)}-01`;
  if (period === "yearly") return `${date.slice(0, 4)}-01-01`;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const offset = (parsed.getUTCDay() + 6) % 7;
  parsed.setUTCDate(parsed.getUTCDate() - offset);
  return parsed.toISOString().slice(0, 10);
}

export async function listHoroscopes(
  query: z.infer<typeof horoscopeListQuerySchema>,
) {
  const where: Prisma.HoroscopeWhereInput = {};
  if (query.sign) {
    const sign = await db.sign.findUnique({
      where: { slug: query.sign },
      select: { id: true },
    });
    if (!sign) return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
    where.signId = sign.id;
  }
  if (query.locale) where.locale = query.locale as Locale;
  if (query.period) where.period = query.period as HoroscopePeriod;
  if (query.status) where.status = query.status as HoroscopeStatus;
  if (query.date) {
    where.startDate = new Date(
      `${startDateForFilter(query.period, query.date)}T00:00:00.000Z`,
    );
  }
  if (query.q) {
    where.summary = { contains: query.q, mode: "insensitive" };
  }

  const [total, rows] = await Promise.all([
    db.horoscope.count({ where }),
    db.horoscope.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: { sign: { select: { slug: true, symbol: true } } },
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      sign: row.sign.slug,
      symbol: row.sign.symbol,
      period: row.period,
      locale: row.locale,
      startDate: row.startDate.toISOString().slice(0, 10),
      status: row.status,
      heldAt: row.heldAt ? row.heldAt.toISOString() : null,
      model: row.model,
      summary: row.summary.slice(0, 160),
      updatedAt: row.updatedAt.toISOString(),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getHoroscopeDetail(id: string) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) {
    throw new ApiError("Invalid horoscope id.", "VALIDATION_ERROR", 400);
  }
  const record = await db.horoscope.findUnique({
    where: { id: parsed.data },
    include: {
      sign: {
        select: {
          slug: true,
          symbol: true,
          element: true,
          ruler: true,
          gem: true,
          translations: { select: { locale: true, name: true } },
        },
      },
    },
  });
  if (!record) {
    throw new ApiError("Horoscope not found.", "NOT_FOUND", 404);
  }
  return {
    id: record.id,
    sign: record.sign.slug,
    symbol: record.sign.symbol,
    element: record.sign.element,
    ruler: record.sign.ruler,
    gem: record.sign.gem,
    signNames: Object.fromEntries(
      record.sign.translations.map((item) => [item.locale, item.name]),
    ),
    period: record.period,
    locale: record.locale,
    startDate: record.startDate.toISOString().slice(0, 10),
    status: record.status,
    heldAt: record.heldAt ? record.heldAt.toISOString() : null,
    model: record.model,
    summary: record.summary,
    love: record.love,
    career: record.career,
    money: record.money,
    health: record.health,
    family: record.family,
    luckyNumber: record.luckyNumber,
    luckyColor: record.luckyColor,
    luckyColorHex: record.luckyColorHex,
    luckyDirection: record.luckyDirection,
    advice: record.advice,
    caution: record.caution,
    ratings: record.ratings,
    content: record.content,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function updateHoroscope(
  admin: AdminUser,
  id: string,
  input: z.infer<typeof horoscopeEditSchema>,
) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) {
    throw new ApiError("Invalid horoscope id.", "VALIDATION_ERROR", 400);
  }
  const existing = await db.horoscope.findUnique({
    where: { id: parsed.data },
    include: { sign: { select: { slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Horoscope not found.", "NOT_FOUND", 404);
  }

  const { content, ...fields } = input;
  const updated = await db.horoscope.update({
    where: { id: existing.id },
    data: {
      ...fields,
      ...(content !== undefined
        ? { content: content as Prisma.InputJsonValue }
        : {}),
    },
  });

  await invalidateHoroscopeRecord({
    period: updated.period,
    startDate: updated.startDate.toISOString().slice(0, 10),
    locale: updated.locale,
    slug: existing.sign.slug,
  });
  await logAdminAction({
    adminId: admin.id,
    action: "horoscope.update",
    entityType: "horoscope",
    entityId: updated.id,
    metadata: {
      fields: Object.keys(input),
      period: updated.period,
      startDate: updated.startDate.toISOString().slice(0, 10),
      locale: updated.locale,
      sign: existing.sign.slug,
    },
  });
  return { id: updated.id, updatedAt: updated.updatedAt.toISOString() };
}

export async function setHoroscopeStatus(
  admin: AdminUser,
  id: string,
  action: z.infer<typeof horoscopeStatusActionSchema>["action"],
) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) {
    throw new ApiError("Invalid horoscope id.", "VALIDATION_ERROR", 400);
  }
  const existing = await db.horoscope.findUnique({
    where: { id: parsed.data },
    include: { sign: { select: { slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Horoscope not found.", "NOT_FOUND", 404);
  }

  const nextStatus =
    action === "publish" ? HoroscopeStatus.published : HoroscopeStatus.draft;
  const heldAt = action === "unpublish" ? new Date() : null;
  if (existing.status === nextStatus && Boolean(existing.heldAt) === (heldAt !== null)) {
    return {
      id: existing.id,
      status: existing.status,
      unchanged: true,
    };
  }

  const updated = await db.horoscope.update({
    where: { id: existing.id },
    data: { status: nextStatus, heldAt },
  });

  await invalidateHoroscopeRecord({
    period: updated.period,
    startDate: updated.startDate.toISOString().slice(0, 10),
    locale: updated.locale,
    slug: existing.sign.slug,
  });
  await logAdminAction({
    adminId: admin.id,
    action:
      action === "publish" ? "horoscope.publish" : "horoscope.unpublish",
    entityType: "horoscope",
    entityId: updated.id,
    metadata: {
      period: updated.period,
      startDate: updated.startDate.toISOString().slice(0, 10),
      locale: updated.locale,
      sign: existing.sign.slug,
      previousStatus: existing.status,
      held: heldAt !== null,
    },
  });
  return { id: updated.id, status: updated.status, unchanged: false };
}
