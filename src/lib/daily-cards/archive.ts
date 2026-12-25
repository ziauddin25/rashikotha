import { zipSync } from "fflate";
import { zodiacSigns } from "@/src/constants/signs";
import { ApiError } from "@/src/lib/api/http";
import { renderOverviewCardImage } from "./overview-card";
import { renderSignCardImage } from "./sign-card";

function cardError(name: string, error: unknown): ApiError {
  const detail = error instanceof Error ? error.message : String(error);
  return new ApiError(
    `Could not render ${name}: ${detail}`,
    "CARD_RENDER_FAILED",
    503,
  );
}

export async function createDailyCardArchive(date: string) {
  const images: { name: string; image: ArrayBuffer }[] = [];

  for (const sign of zodiacSigns) {
    const name = `${sign.slug}.png`;
    try {
      const image = await renderSignCardImage({
        period: "daily",
        locale: "bn",
        date,
        slug: sign.slug,
      });
      if (!image) {
        throw new Error("horoscope card data is not available");
      }
      images.push({ name, image });
    } catch (error) {
      throw cardError(name, error);
    }
  }

  try {
    images.push({
      name: "overview.png",
      image: await renderOverviewCardImage(date),
    });
  } catch (error) {
    throw cardError("overview.png", error);
  }

  const files = Object.fromEntries(
    images.map(({ name, image }) => [name, new Uint8Array(image)]),
  );
  return Buffer.from(zipSync(files, { level: 0 }));
}
