import { zipSync } from "fflate";
import { generateDailyCardImages } from "./generate";

export async function createDailyCardArchive(date: string, baseUrl: string) {
  const images = await generateDailyCardImages(date, baseUrl);
  const files = Object.fromEntries(
    images.map(({ name, image }) => [name, image]),
  );
  return Buffer.from(zipSync(files, { level: 0 }));
}
