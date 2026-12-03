import Anthropic from "@anthropic-ai/sdk";
import { HoroscopePeriod, HoroscopeStatus } from "@prisma/client";
import { z } from "zod";
import { calculateBirthChart } from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import type { AppLocale } from "@/src/lib/i18n-format";
import { getPeriodStartDate } from "@/src/lib/ai/generate";
import { getAuthenticatedUser } from "./auth";
import {
  ApiError,
  parseDateAtDhakaNoon,
  readJsonBody,
  successResponse,
} from "./http";
import { enforceChatDailyLimit } from "./rate-limit";
import type { NextRequest } from "next/server";

const kundliSchema = z
  .object({
    dob: z.iso.date(),
    tob: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    tz: z
      .string()
      .min(1)
      .max(64)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "tz must be a valid IANA timezone."),
  })
  .strict();

const personalSchema = z
  .object({ chartId: z.string().min(1).max(64) })
  .strict();
const chatSchema = z
  .object({
    chartId: z.string().min(1).max(64).optional(),
    messages: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(4000),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict()
  .refine((value) => value.messages.at(-1)?.role === "user", {
    message: "The final chat message must be from the user.",
  });

function currentDhakaDate(): string {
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

export async function createKundli(request: NextRequest, locale: AppLocale) {
  const input = await readJsonBody(request, kundliSchema);
  if (input.dob > currentDhakaDate()) {
    throw new ApiError("dob cannot be in the future.", "VALIDATION_ERROR", 400);
  }

  let chart: ReturnType<typeof calculateBirthChart>;
  try {
    chart = calculateBirthChart({
      dateOfBirth: input.dob,
      timeOfBirth: input.tob,
      latitude: input.lat,
      longitude: input.lng,
      timeZone: input.tz,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new ApiError(
        "The birth time is invalid for the supplied timezone.",
        "VALIDATION_ERROR",
        400,
      );
    }
    throw error;
  }
  return successResponse(chart, locale, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function getPersonalHoroscope(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const input = await readJsonBody(request, personalSchema);
  const chart = await db.chart.findFirst({
    where: { id: input.chartId, userId: user.id },
    include: { sign: true },
  });
  if (!chart || !chart.sign) {
    throw new ApiError("Birth chart not found.", "NOT_FOUND", 404);
  }

  const today = currentDhakaDate();
  const startDate = getPeriodStartDate(
    HoroscopePeriod.daily,
    parseDateAtDhakaNoon(today),
  );
  const horoscope = await db.horoscope.findUnique({
    where: {
      signId_period_startDate_locale: {
        signId: chart.sign.id,
        period: HoroscopePeriod.daily,
        startDate: new Date(`${startDate}T00:00:00.000Z`),
        locale,
      },
    },
  });
  if (!horoscope || horoscope.status !== HoroscopeStatus.published) {
    throw new ApiError(
      "A daily horoscope is not available for this chart yet.",
      "NOT_FOUND",
      404,
    );
  }

  return successResponse(
    {
      date: startDate,
      sign: chart.sign.slug,
      chart: chart.chartData,
      horoscope: {
        summary: horoscope.summary,
        love: horoscope.love,
        career: horoscope.career,
        money: horoscope.money,
        health: horoscope.health,
        family: horoscope.family,
        ratings: horoscope.ratings,
        luckyNumber: horoscope.luckyNumber,
        luckyColor: horoscope.luckyColor,
        luckyDirection: horoscope.luckyDirection,
        advice: horoscope.advice,
        caution: horoscope.caution,
      },
    },
    locale,
  );
}

const chatDisclaimers: Record<AppLocale, string> = {
  bn: "রাশিকথা: এটি কেবল নির্দেশনা ও বিনোদনের জন্য; চিকিৎসা, আইনি বা আর্থিক পরামর্শ নয়।",
  en: "Rashikotha: For guidance and entertainment only; not medical, legal, or financial advice.",
  hi: "राशिकथा: यह केवल मार्गदर्शन और मनोरंजन के लिए है; चिकित्सा, कानूनी या वित्तीय सलाह नहीं।",
};

function readChatConfig() {
  const key = z.string().min(1).safeParse(process.env.ANTHROPIC_API_KEY);
  if (!key.success) {
    throw new ApiError("AI chat is not configured.", "AI_NOT_CONFIGURED", 503);
  }
  const model =
    process.env.AI_MODEL_CHAT?.trim() || "claude-sonnet-4-5-20250929";
  return { key: key.data, model };
}

export async function streamJyotishiChat(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const input = await readJsonBody(request, chatSchema);
  const config = readChatConfig();
  await enforceChatDailyLimit(user.id);

  let chartContext = "No birth chart context was supplied.";
  if (input.chartId) {
    const chart = await db.chart.findFirst({
      where: { id: input.chartId, userId: user.id },
      include: { sign: true },
    });
    if (!chart) throw new ApiError("Birth chart not found.", "NOT_FOUND", 404);
    chartContext = JSON.stringify({
      sign: chart.sign?.slug,
      chart: chart.chartData,
    });
  }

  const anthropic = new Anthropic({ apiKey: config.key });
  const stream = anthropic.messages.stream({
    model: config.model,
    max_tokens: 800,
    system: [
      "You are Jyotishi, a warm and practical astrology guide.",
      "Use only the supplied chart context; never invent planetary positions or claim certainty about the future.",
      "Offer positive, practical reflection. Do not diagnose or provide medical, legal, or financial advice; encourage qualified professional help for those matters.",
      "Refuse requests for guaranteed outcomes, fear-based predictions, or certainty about illness, death, or money.",
      `Answer in locale ${locale}.`,
      `Chart context: ${chartContext}`,
    ].join("\n"),
    messages: input.messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  });

  const encoder = new TextEncoder();
  const responseStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(`${chatDisclaimers[locale]}\n\n`));
      try {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(responseStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
