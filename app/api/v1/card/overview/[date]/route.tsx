import { renderOverviewCardImage } from "@/src/lib/daily-cards/overview-card";
import { ApiError } from "@/src/lib/api/http";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ date: string }> },
) {
  const { date } = await params;
  try {
    const image = await renderOverviewCardImage(date);
    return new Response(image, {
      headers: { "Content-Type": "image/png" },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return new Response(error.message, { status: error.status });
    }
    console.error("Could not render horoscope overview card.", error);
    return new Response("Could not render horoscope overview card.", {
      status: 500,
    });
  }
}
