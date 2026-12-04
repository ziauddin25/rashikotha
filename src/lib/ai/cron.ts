import { createHash, timingSafeEqual } from "node:crypto";
import { HoroscopePeriod } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { generateHoroscopesForDate } from "./generate";
import {
  resolveHoroscopeDateRange,
  type HoroscopePeriod as PagePeriod,
} from "@/src/lib/horoscope/dates";

const cronPeriods = {
  daily: HoroscopePeriod.daily,
  weekly: HoroscopePeriod.weekly,
  monthly: HoroscopePeriod.monthly,
  yearly: HoroscopePeriod.yearly,
} as const;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || !authorization?.startsWith("Bearer ")) return false;

  const supplied = authorization.slice("Bearer ".length);
  const expectedDigest = createHash("sha256").update(secret).digest();
  const suppliedDigest = createHash("sha256").update(supplied).digest();
  return timingSafeEqual(expectedDigest, suppliedDigest);
}

function isRunDate(period: HoroscopePeriod, date: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "long",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  const month = Number(values.month);
  const day = Number(values.day);

  switch (period) {
    case HoroscopePeriod.daily:
      return true;
    case HoroscopePeriod.weekly:
      return values.weekday === "Monday";
    case HoroscopePeriod.monthly:
      return day === 1;
    case HoroscopePeriod.yearly:
      return (month === 1 && day === 1) || (month === 4 && day === 14);
  }
}

export async function handleCronRequest(
  request: NextRequest,
  key: keyof typeof cronPeriods,
) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "CRON_NOT_CONFIGURED",
          message: "Cron authentication is not configured.",
        },
      },
      { status: 503 },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "A valid cron authorization is required.",
        },
      },
      { status: 401 },
    );
  }

  const period = cronPeriods[key];
  const now = new Date();
  if (!isRunDate(period, now)) {
    return NextResponse.json({
      success: true,
      data: { skipped: true, reason: "Not a scheduled Dhaka date." },
    });
  }

  try {
    const pagePeriod = key as PagePeriod;
    const current = resolveHoroscopeDateRange(pagePeriod, undefined, now);
    const result = await generateHoroscopesForDate(period, current.start);
    return NextResponse.json({ success: true, data: [result] });
  } catch (error) {
    console.error(`Cron generation failed for ${key}:`, error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "GENERATION_FAILED",
          message:
            "Horoscope generation failed. Check server logs for details.",
        },
      },
      { status: 500 },
    );
  }
}
