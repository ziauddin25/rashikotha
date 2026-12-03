import { NextRequest } from "next/server";
import { z } from "zod";
import { enforceRequestLimit } from "@/src/lib/api/rate-limit";
import { ApiError, handleApiError } from "@/src/lib/api/http";

const querySchema = z
  .string()
  .trim()
  .min(3)
  .max(120)
  .refine((value) => !value.includes(";"));
const responseSchema = z.object({
  results: z
    .array(
      z.object({
        formatted: z.string(),
        lat: z.number(),
        lon: z.number(),
        timezone: z.object({ name: z.string() }).optional(),
      }),
    )
    .max(10),
});

export async function GET(request: NextRequest) {
  try {
    await enforceRequestLimit(request);
    const parsed = querySchema.safeParse(request.nextUrl.searchParams.get("q"));
    if (!parsed.success)
      throw new ApiError(
        "Enter at least 3 characters to search.",
        "VALIDATION_ERROR",
        400,
      );
    const token = process.env.GEOCODING_API_KEY;
    if (!token)
      throw new ApiError(
        "Place search is not configured.",
        "SERVICE_UNAVAILABLE",
        503,
      );
    const language = z
      .enum(["bn", "en", "hi"])
      .catch("bn")
      .parse(request.nextUrl.searchParams.get("lang"));
    const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
    url.searchParams.set("text", parsed.data);
    url.searchParams.set("apiKey", token);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "5");
    url.searchParams.set("lang", language);
    const upstream = await fetch(url, {
      signal: request.signal,
      cache: "no-store",
    });
    if (!upstream.ok)
      throw new ApiError("Place search is unavailable.", "UPSTREAM_ERROR", 502);
    const parsedResponse = responseSchema.safeParse(await upstream.json());
    if (!parsedResponse.success)
      throw new ApiError(
        "Place search returned invalid data.",
        "UPSTREAM_ERROR",
        502,
      );
    return Response.json(
      parsedResponse.data.results.map((place) => ({
        name: place.formatted,
        latitude: place.lat,
        longitude: place.lon,
        timezone: place.timezone?.name,
      })),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
