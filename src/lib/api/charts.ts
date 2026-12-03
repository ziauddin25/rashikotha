import type { Prisma } from "@prisma/client";
import { calculateBirthChart } from "@/src/lib/astro";
import { db } from "@/src/lib/db";
import {
  assertBirthDateNotFuture,
  savedBirthChartInputSchema,
} from "./birth-chart-input";
import { encryptBirthDetails } from "./birth-details";
import { getAuthenticatedUser } from "./auth";
import { ApiError, readJsonBody, successResponse } from "./http";
import type { AppLocale } from "@/src/lib/i18n-format";
import type { NextRequest } from "next/server";
import { z } from "zod";

export async function createSavedChart(
  request: NextRequest,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const input = await readJsonBody(request, savedBirthChartInputSchema);
  assertBirthDateNotFuture(input.dob);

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

  const sign = await db.sign.findUnique({
    where: { slug: chart.moonSign },
    select: { id: true },
  });
  if (!sign) {
    throw new ApiError(
      "Zodiac sign data is not available.",
      "CONTENT_UNAVAILABLE",
      503,
    );
  }

  const encryptedBirthDetails = encryptBirthDetails(user.id, {
    dob: input.dob,
    tob: input.tob,
    lat: input.lat,
    lng: input.lng,
    tz: input.tz,
  });
  const birthEncrypted = new Uint8Array(encryptedBirthDetails.byteLength);
  birthEncrypted.set(encryptedBirthDetails);
  const planets = Object.fromEntries(
    Object.entries(chart.planets).map(([name, position]) => [
      name,
      {
        tropicalLongitude: position.tropicalLongitude,
        siderealLongitude: position.siderealLongitude,
        sign: position.sign,
        degreeInSign: position.degreeInSign,
      },
    ]),
  );
  const chartData: Prisma.InputJsonObject = {
    ascendant: {
      tropicalLongitude: chart.ascendant.tropicalLongitude,
      siderealLongitude: chart.ascendant.siderealLongitude,
      sign: chart.ascendant.sign,
      degreeInSign: chart.ascendant.degreeInSign,
    },
    moonSign: chart.moonSign,
    planets,
    houses: { ...chart.houses },
    tithi: {
      index: chart.tithi.index,
      name: chart.tithi.name,
      paksha: chart.tithi.paksha,
    },
    nakshatra: {
      index: chart.nakshatra.index,
      name: chart.nakshatra.name,
      pada: chart.nakshatra.pada,
    },
  };
  const saved = await db.chart.create({
    data: {
      userId: user.id,
      name: input.name ?? null,
      dob: null,
      tob: null,
      latitude: null,
      longitude: null,
      timezone: null,
      birthEncrypted,
      chartData,
      signId: sign.id,
    },
    select: {
      id: true,
      name: true,
      createdAt: true,
    },
  });

  return successResponse(
    {
      chart: {
        id: saved.id,
        name: saved.name,
        createdAt: saved.createdAt.toISOString(),
        sign: chart.moonSign,
      },
    },
    locale,
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

export async function listSavedCharts(request: NextRequest, locale: AppLocale) {
  const user = await getAuthenticatedUser(request);
  const charts = await db.chart.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      createdAt: true,
      sign: { select: { slug: true } },
    },
  });

  return successResponse(
    {
      charts: charts.map((chart) => ({
        id: chart.id,
        name: chart.name,
        createdAt: chart.createdAt.toISOString(),
        sign: chart.sign?.slug ?? null,
      })),
    },
    locale,
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function deleteSavedChart(
  request: NextRequest,
  id: string,
  locale: AppLocale,
) {
  const user = await getAuthenticatedUser(request);
  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) {
    throw new ApiError("Invalid chart ID.", "VALIDATION_ERROR", 400);
  }

  const result = await db.chart.deleteMany({
    where: { id: parsedId.data, userId: user.id },
  });
  if (result.count === 0) {
    throw new ApiError("Birth chart not found.", "NOT_FOUND", 404);
  }

  return successResponse({ deleted: true }, locale, {
    headers: { "Cache-Control": "no-store" },
  });
}
