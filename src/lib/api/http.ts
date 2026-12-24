import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { AppLocale } from "@/src/lib/i18n-format";

const localeSchema = z.enum(["bn", "en", "hi"]);

const databaseUnavailableCodes = new Set([
  "P1000",
  "P1001",
  "P1002",
  "P1003",
  "P1008",
  "P1017",
  "P2024",
]);

function isDatabaseUnavailable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    databaseUnavailableCodes.has(error.code)
  ) {
    return true;
  }
  if (error instanceof Error) {
    return /can't reach database server|database connection|connection pool/i.test(
      error.message,
    );
  }
  return false;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly headers?: HeadersInit,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getApiLocale(request: NextRequest): AppLocale {
  const raw = request.nextUrl.searchParams.get("lang") ?? "bn";
  const parsed = localeSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("lang must be bn, en, or hi.", "VALIDATION_ERROR", 400);
  }
  return parsed.data;
}

export function successResponse<T>(
  data: T,
  locale: AppLocale,
  init?: ResponseInit,
) {
  return NextResponse.json(
    {
      success: true,
      data,
      meta: { locale, generatedAt: new Date().toISOString() },
    },
    init,
  );
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  headers?: HeadersInit,
) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return errorResponse(error.code, error.message, error.status, error.headers);
  }
  if (error instanceof z.ZodError) {
    return errorResponse(
      "VALIDATION_ERROR",
      error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
      400,
    );
  }
  if (isDatabaseUnavailable(error)) {
    console.error("Database unavailable:", error);
    return errorResponse(
      "SERVICE_UNAVAILABLE",
      "The service is temporarily unavailable. Please try again shortly.",
      503,
    );
  }
  console.error("API request failed:", error);
  return errorResponse(
    "INTERNAL_ERROR",
    "The request could not be completed.",
    500,
  );
}

export async function readJsonBody<T>(
  request: NextRequest,
  schema: z.ZodType<T>,
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("Request body must be valid JSON.", "VALIDATION_ERROR", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(
      parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; "),
      "VALIDATION_ERROR",
      400,
    );
  }
  return parsed.data;
}

export function parseDateQuery(request: NextRequest): string {
  const value = request.nextUrl.searchParams.get("date");
  if (!value) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  const parsed = z.iso.date().safeParse(value);
  if (!parsed.success) {
    throw new ApiError("date must use YYYY-MM-DD format.", "VALIDATION_ERROR", 400);
  }
  return parsed.data;
}

export function parseDateAtDhakaNoon(date: string): Date {
  return new Date(`${date}T06:00:00.000Z`);
}

export function clientIp(request: NextRequest): string {
  const raw =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!raw || raw.length > 64) return "unknown";
  return raw;
}
