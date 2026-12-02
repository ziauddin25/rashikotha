import { handleCronRequest } from "@/src/lib/ai/cron";
import type { NextRequest } from "next/server";

export const maxDuration = 300;

export function GET(request: NextRequest) {
  return handleCronRequest(request, "monthly");
}
