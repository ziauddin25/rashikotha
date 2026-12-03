import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/src/lib/ai/cron";
import { sendDailyNotifications } from "@/src/lib/notifications/delivery";

export const maxDuration = 300;

export async function GET(request: NextRequest) {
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
  if (!isAuthorizedCronRequest(request)) {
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
  try {
    const result = await sendDailyNotifications();
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("Notification cron failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOTIFICATION_FAILED",
          message:
            "Notification delivery failed. Check server logs for details.",
        },
      },
      { status: 500 },
    );
  }
}
