import type { NextRequest } from "next/server";
import { clearSessionCookie } from "@/src/lib/api/auth";
import {
  ApiError,
  handleApiError,
  parseDateQuery,
  readJsonBody,
  successResponse,
} from "@/src/lib/api/http";
import { createDailyCardArchive } from "@/src/lib/daily-cards/archive";
import { adminLogin } from "@/src/lib/admin/login";
import { requireAdminApi } from "@/src/lib/admin/auth";
import { getAdminOverview } from "@/src/lib/admin/overview";
import {
  getHoroscopeDetail,
  horoscopeEditSchema,
  horoscopeListQuerySchema,
  horoscopeStatusActionSchema,
  listHoroscopes,
  setHoroscopeStatus,
  updateHoroscope,
} from "@/src/lib/admin/horoscopes";
import {
  generationConfig,
  generationLogsQuerySchema,
  generationRunSchema,
  listGenerationLogs,
  runGeneration,
} from "@/src/lib/admin/generation";
import { getPanjikaOrThrow } from "@/src/lib/admin/panjika";
import { runHealthChecks } from "@/src/lib/admin/health";
import {
  activityQuerySchema,
  listActivity,
} from "@/src/lib/admin/activity";
import {
  getUserDetail,
  getUserStats,
  listUsers,
  setUserDeleted,
  userActionSchema,
  userListQuerySchema,
} from "@/src/lib/admin/users";
import {
  analyticsRangeSchema,
  analyticsStatus,
  getAnalyticsBreakdowns,
  getAnalyticsOverview,
  getAnalyticsPages,
} from "@/src/lib/admin/analytics";

export const maxDuration = 300;

const NO_STORE = { "Cache-Control": "no-store" } as const;

function ok<T>(data: T) {
  return successResponse(data, "en", { headers: NO_STORE });
}

export function queryObject(request: NextRequest): Record<string, string> {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  // The shared API client always appends ?lang=<locale>; admin schemas are
  // strict and do not accept it.
  delete params.lang;
  return params;
}

async function dispatch(request: NextRequest, path: string[]) {
  const method = request.method;

  if (method === "POST" && path.length === 1 && path[0] === "login") {
    return adminLogin(request);
  }

  const admin = await requireAdminApi(request);

  if (
    method === "GET" &&
    path.length === 2 &&
    path[0] === "cards" &&
    path[1] === "download"
  ) {
    const date = parseDateQuery(request);
    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://127.0.0.1:${process.env.PORT ?? "3000"}`);
    const archive = await createDailyCardArchive(date, baseUrl);
    return new Response(archive, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="rashikotha-daily-cards-${date}.zip"`,
        "Content-Length": String(archive.byteLength),
        "Content-Type": "application/zip",
      },
    });
  }

  if (method === "POST" && path.length === 1 && path[0] === "logout") {
    const response = ok({ loggedOut: true });
    clearSessionCookie(response);
    return response;
  }

  if (method === "GET" && path.length === 1 && path[0] === "me") {
    return ok({ user: admin });
  }

  if (method === "GET" && path.length === 1 && path[0] === "overview") {
    return ok(await getAdminOverview());
  }

  if (method === "GET" && path.length === 1 && path[0] === "horoscopes") {
    const query = horoscopeListQuerySchema.parse(queryObject(request));
    return ok(await listHoroscopes(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "horoscopes") {
    return ok(await getHoroscopeDetail(path[1]));
  }

  if (method === "PATCH" && path.length === 2 && path[0] === "horoscopes") {
    const input = await readJsonBody(request, horoscopeEditSchema);
    return ok(await updateHoroscope(admin, path[1], input));
  }

  if (
    method === "POST" &&
    path.length === 3 &&
    path[0] === "horoscopes" &&
    path[2] === "status"
  ) {
    const input = await readJsonBody(request, horoscopeStatusActionSchema);
    return ok(await setHoroscopeStatus(admin, path[1], input.action));
  }

  if (method === "POST" && path.length === 2 && path[0] === "generation" && path[1] === "run") {
    const input = await readJsonBody(request, generationRunSchema);
    return ok(await runGeneration(admin, input));
  }

  if (method === "GET" && path.length === 2 && path[0] === "generation" && path[1] === "logs") {
    const query = generationLogsQuerySchema.parse(queryObject(request));
    return ok(await listGenerationLogs(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "generation" && path[1] === "config") {
    return ok(generationConfig());
  }

  if (method === "GET" && path.length === 1 && path[0] === "panjika") {
    return ok(
      getPanjikaOrThrow(request.nextUrl.searchParams.get("date") ?? undefined),
    );
  }

  if (method === "GET" && path.length === 1 && path[0] === "health") {
    return ok(await runHealthChecks());
  }

  if (method === "GET" && path.length === 1 && path[0] === "activity") {
    const query = activityQuerySchema.parse(queryObject(request));
    return ok(await listActivity(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "users" && path[1] === "stats") {
    return ok(await getUserStats());
  }

  if (method === "GET" && path.length === 1 && path[0] === "users") {
    const query = userListQuerySchema.parse(queryObject(request));
    return ok(await listUsers(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "users") {
    return ok(await getUserDetail(path[1]));
  }

  if (method === "POST" && path.length === 3 && path[0] === "users" && path[2] === "actions") {
    const input = await readJsonBody(request, userActionSchema);
    return ok(await setUserDeleted(admin, path[1], input.action));
  }

  if (method === "GET" && path.length === 2 && path[0] === "analytics" && path[1] === "status") {
    return ok(analyticsStatus());
  }

  if (method === "GET" && path.length === 2 && path[0] === "analytics" && path[1] === "overview") {
    const query = analyticsRangeSchema.parse(queryObject(request));
    return ok(await getAnalyticsOverview(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "analytics" && path[1] === "pages") {
    const query = analyticsRangeSchema.parse(queryObject(request));
    return ok(await getAnalyticsPages(query));
  }

  if (method === "GET" && path.length === 2 && path[0] === "analytics" && path[1] === "breakdowns") {
    const query = analyticsRangeSchema.parse(queryObject(request));
    return ok(await getAnalyticsBreakdowns(query));
  }

  throw new ApiError("Admin endpoint not found.", "NOT_FOUND", 404);
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function handleRequest(request: NextRequest, context: RouteContext) {
  try {
    const { path } = await context.params;
    return await dispatch(request, path);
  } catch (error) {
    return handleApiError(error);
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}
