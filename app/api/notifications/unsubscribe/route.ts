import { NextRequest } from "next/server";
import { db } from "@/src/lib/db";
import {
  readUnsubscribeToken,
  unsubscribePage,
} from "@/src/lib/notifications/delivery";

function localeFromRequest(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("lang");
  return raw === "en" || raw === "hi" ? raw : "bn";
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!readUnsubscribeToken(token)) {
    return new Response("Invalid unsubscribe link.", { status: 400 });
  }
  return new Response(unsubscribePage(localeFromRequest(request), token!), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: NextRequest) {
  const id = readUnsubscribeToken(request.nextUrl.searchParams.get("token"));
  if (!id)
    return Response.json(
      { error: "Invalid unsubscribe link." },
      { status: 400 },
    );
  await db.subscription.updateMany({
    where: { id, type: "email", active: true },
    data: { active: false },
  });
  return Response.json(
    { unsubscribed: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
